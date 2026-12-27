# ECU-EN-MCS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-mcs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-mcs.md).

# ECU-EN-MCS — Megawatt Charging System (MCS) Controller: Per-ECU V-Model Dossier

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Canonical ID:** `ECU-EN-MCS` · **Canonical name:** `Megawatt Charging System (MCS) Controller` · **Domain:** D6 Energy, Charging & Thermal  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Maturity / Priority:** `Forward-looking` / `P0` (Wave B, [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2-§3, calibration item 2)  
**Status:** Working derivation aligned to [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) and [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md)  
**Baseline:** [D6 domain V-Model](../domains/06-energy-charging-thermal.md) · [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) · [D6 discovery audit](../audits/missing-ecu-discovery.md) · [ISO 15118 EVCC dossier](./ecu-en-iso15118.md) · [CCM dossier](./ecu-en-ccm.md)

**Input provenance:** `USER-##` (canonical catalogue ID, name and D6 domain allocation); `WEB-A##` ([IEC TS 63379:2026](https://webstore.iec.ch/en/publication/67975) coupler/cable scope, [CharIN MCS](https://www.charin.global/technology/mcs/) requirements, [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html) MCS service); `WEB-B##` (UN R100 / ISO 6469-3 isolation, UN R155 [2025/5], UN R156 01 series, ISO 14229-1:2026, AUTOSAR R24-11 E2E/Dem); `DERIVED` (V-Model decomposition, SWC partitioning, DTC/UDS and test artefacts in this dossier).

**Calibration rule:** every ASIL, FTTI, timer, current-derate curve, cipher, curve and threshold value not quoted verbatim from a cited public source is marked *(illustrative)* or *(assumption)*. Spec Kit and `spec-kit-v-model` are toolchain references in plain code only; no local-only paths are linked.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept and role boundaries

`ECU-EN-MCS` is the **vehicle-side Megawatt Charging System (MCS) Controller** for heavy-duty (>1 MW DC conductive) charging, centred on the MCS vehicle inlet. It is a *new* canonical ID proposed by [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2-§3 because no one of the 153 catalogue entries covers the coupler/cable thermal supervision, 1,250 V / 3,000 A class safety case or the ISO 15118-20/Amd 1:2026 MCS service at the vehicle inlet.

Primary standards basis, retrieved and verified `accessed 2026-12-26`:

- [IEC TS 63379:2026](https://webstore.iec.ch/en/publication/67975) — *Vehicle connector, vehicle inlet and cable assembly for megawatt DC charging*. Scope: vehicle couplers with pins and contact-tubes of standardized configuration and cable assemblies for EV conductive charging systems incorporating control means, with **rated operating voltage not exceeding 1,500 V DC and rated current up to and including 3,000 A**, employing **a) thermal sensing, or b) thermal transport and thermal sensing**, with the system architecture described in 4.100 *(standard-defined)*.
- [CharIN MCS](https://www.charin.global/technology/mcs/) requirements for the Class 6, 7 and 8 heavy-duty segment: **single conductive plug, max 1,250 V and 3,000 A DC, Ethernet + ISO/IEC 15118-20, touch safe (UL 2251), on-handle software-interpreted override switch, cyber-secure, V2X bidirectional**, capable of automated charging *(standard/association-defined)*.
- [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html) adds the **MCS service**, AC DER service and an improved security concept to the EVCC/SECC application layer *(standard-defined)*.

**Authority split (no duplicated ownership):**

| Function | Owner | Rationale |
|---|---|---|
| Coupler pins/contact-tubes, vehicle inlet, cable assembly, thermal sensing and thermal transport | IEC TS 63379:2026 hardware + `ECU-EN-MCS` vehicle-side sensing/derate | Coupler temperature governs current ceiling; certification is hardware-plus-controller |
| HVIL loop, proximity/lock, coolant interlock, emergency override switch, local contactor gate-driver disable | `ECU-EN-MCS` (`SWC-EN-MCS-SAFE`) + `ECU-PT-HV-JB` + G4 `ECU-SY-SAFE` | Hard real-time `EDGE-LOCAL` path, never gated on HPC availability |
| On-board isolation resistance monitoring | `ECU-EN-IMD` (discovered P1 ID, plain code) and `ECU-PT-HV-JB`, consumed by `SWC-EN-MCS-SAFE` | UN R100 on-board IMD is a distinct certification artefact; `ECU-EN-MCS` consumes the validated result |
| ISO 15118-20 TLS 1.3 mTLS, V2GTP/IPv6, EXI, certificate and revocation handling | `ECU-EN-ISO15118` (in-vehicle EVCC on `HPC-CENTRAL`) | `ECU-EN-MCS` terminates the off-board 1000BASE-T link and forwards authenticated V2GTP frames; it never implements a second PKI |
| Battery charge/discharge envelope, HV contactor junction and precharge | `ECU-PT-BMS`, `ECU-PT-HV-JB` | MCS current ceiling is a *request* intersected with BMS and HV-JB limits |
| Off-board EVSE, SECC, grid interconnection and revenue metering | Off-board EVSE / SECC | Outside the vehicle boundary (consistent with [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) `G-D6-01`) |

Four named SWCs implement this split: `SWC-EN-MCS-COUPL` (coupler sensing, proximity/lock and thermal derate), `SWC-EN-MCS-SAFE` (HVIL, isolation and contactor interlock), `SWC-EN-MCS-SESS` (MCS Ethernet link and Amd 1 MCS service adapter), `SWC-EN-MCS-DIA` (UDS/DTC, calibration and variant management).

```mermaid
flowchart TD
    EVSE["Off-board MCS EVSE and SECC: IEC 61851-23 and ISO 15118-20 Amd 1"] -->|"1000BASE-T Ethernet and ISO 15118-20 MCS service"| MCS["ECU-EN-MCS at vehicle inlet"]
    COUPL["IEC TS 63379 MCS inlet cable assembly: thermal sensing and thermal transport"] -->|"contact tube temp cable temp proximity lock"| MCS
    OVER["On-handle software-interpreted override switch"] -->|"hardwired and diagnostic state"| MCS
    MCS -->|"1000BASE-T1 TSN V2GTP frames"| EVCC["ECU-EN-ISO15118 EVCC on HPC-CENTRAL"]
    MCS -->|"CAN FD E2E: mcs_current_ceiling hvil_ok derate_state"| HVJB["ECU-PT-HV-JB and G4 ECU-SY-SAFE"]
    MCS -->|"coolant valve and pump command"| COOLP["ECU-EN-COOLP and ECU-EN-TSUP"]
    IMD["ECU-EN-IMD isolation resistance monitor"] -->|"isol_r_ohm_per_v and imd_status"| MCS
    BMS["ECU-PT-BMS"] -->|"allowed charge current and voltage"| MCS
    MCS -->|"mcs_ceiling_request"| BMS
    EVCC -->|"authorized setpoints and billing session"| MCS
    MCS -->|"Dem events and UDS over DoIP"| DCM["Dcm Dem and diagnostic tester"]
```

### 1.2 Placement gate assessment G1-G5

| Gate | Criterion (D6 domain charter) | Assessment for `ECU-EN-MCS` | Consequence |
|---|---|---|---|
| `G1` | Hard real-time local loop with fast FTTI on `EDGE-LOCAL` | **Primary gate.** Contact-tube thermal runaway, HVIL opening, coolant loss, proximity/lock loss and override switch require local ASIL-D supervision with FTTI < 20 ms *(illustrative, aligned to D6 `REQ-EN-SAF-001`)*. | Dedicated inlet-local ECU; local hardwired disable path independent of HPC |
| `G2` | Regional I/O and local switching on `ZCU-*` | **Interface.** Zone controller routes CAN FD / 1000BASE-T1 and supplies coolant actuator bus; MCS sensor and safety I/O are not consolidated into a generic ZCU driver | MCS sensing stays on `ECU-EN-MCS`; ZCU provides transport only |
| `G3` | Cross-zone optimisation and external protocols on `HPC-CENTRAL` | **Interface.** ISO 15118-20/Amd 1 MCS service, TLS 1.3 mTLS, PKI and EXI remain on `ECU-EN-ISO15118` | `ECU-EN-MCS` forwards V2GTP, never terminates TLS itself |
| `G4` | Independent safety supervision | **Interface.** `ECU-SY-SAFE` and `ECU-PT-HV-JB` enforce independent HV shutdown and gate-driver disable | MCS fault sets a request and hardwired safe state; no single-channel authority |
| `G5` | Retained dedicated ECU to avoid recertification | **Triggered.** IEC TS 63379:2026 coupler/cable thermal certification and UL 2251 / NRTL touch-safe basis are tied to the inlet hardware and its supervision | Dedicated controller preserves coupler/cable certification boundary under zonal consolidation |

### 1.3 Host, SoC class, stack, safety, power and variant envelope

| Attribute | Derivation | Status |
|---|---|---|
| Host | Dedicated `EDGE-LOCAL` inlet controller near MCS vehicle inlet, with hardwired connection to `ECU-PT-HV-JB` and G4 `ECU-SY-SAFE` *(assumption)* | Discovery §3 *(assumption)* |
| SoC class | ASIL-D capable automotive MCU with hardware lockstep, redundant ADC/thermistor channels, HSM for diagnostic authentication and secure boot *(illustrative selection)* | *(illustrative)* |
| Stack | AUTOSAR CP (ASIL-D safety and coupler tasks) + CP/AP gateway for 1000BASE-T1 TSN / gPTP, SOME/IP and Some/IP-SD; CAN FD E2E and SecOC to `ECU-PT-HV-JB`; LIN or PWM coolant actuator interface; 1000BASE-T Ethernet to off-board EVSE; ISO 13400 DoIP and ISO 14229-1:2026 UDS; ISO 15118-20/Amd 1 MCS service transport to `ECU-EN-ISO15118` *(assumption)* | D6 stack baseline + *(assumption)* |
| Safety target | ASIL-D *(illustrative)* for thermal/HVIL/coolant interlock and contactor disable request; ASIL-B *(illustrative)* for MCS service adapter; ISO 26262-3:2018 scope excludes electric shock, fire and energy-release hazards unless caused by malfunctioning E/E behaviour; ISO 21448:2022 SOTIF not claimed for the coupler controller itself, applies only if automated docking/alignment perception is added | Pending OEM HARA / TARA |
| FTTI | < 20 ms *(illustrative)* for coupler-overtemperature, HVIL-open and coolant-loss safe-state transition, aligned to D6 `REQ-EN-SAF-001`; DFA per ISO 26262-9:2018 Clause 5.4.9 / Table 1 | *(illustrative)* |
| Security baseline | ISO/SAE 21434:2021 TARA, UN R155 [2025/5] CSMS, UN R156 01 series SUMS/RXSWIN, TLS 1.3 mTLS terminated in `ECU-EN-ISO15118`, SecOC/MACsec on in-vehicle safety signals, HSM-backed `0x29` diagnostic authentication *(assumption)* | Public standards + *(assumption)* |
| Electrical envelope | Rated coupler/cable class up to 1,500 V DC and 3,000 A per IEC TS 63379:2026; CharIN MCS system target 1,250 V DC / 3,000 A; 12 V or 24 V LV supply domain *(assumption for HDV)* | Standards-quoted + *(assumption)* |
| EMC / environment | UN R10 07 series (EUR-Lex 2026/2583) conducted/radiated emission and immunity during >1 MW charging; ISO 16750-2:2023 transients and ISO 16750-4:2023 climatic code for inlet/underbody mounting *(assumption)* | Public standard + *(assumption)* |
| `VAR-HDV-MCS-001` | Class 6-8 heavy-duty BEV tractor with MCS inlet, liquid-cooled cable assembly and 1,250 V / 3,000 A class envelope *(assumption)* | Programme-gated |
| `VAR-HDV-MCS-002` | Depot or off-highway variant with automated charging capability and V2X bidirectional MCS service *(assumption)* | Forward-looking |
| `VAR-CVAN-001` | Commercial van retains CCS via `ECU-EN-CCM` and marks MCS as not fitted *(assumption)* | Variant exclusion |

---

## 2. Use Cases (>=6)

| ID | Use case | Trigger and preconditions | Primary ECU / SWC participants | Expected outcome | Trace |
|---|---|---|---|---|---|
| `UC-EN-MCS-01` | MCS plug-in, proximity/lock and thermal precheck | Driver mates IEC TS 63379 coupler; cable assembly thermal sensing and thermal transport active | `SWC-EN-MCS-COUPL`, `SWC-EN-MCS-SAFE`, `ECU-EN-CCM` (no CCS path active) | Proximity and lock verified, inlet/contact-tube temperatures within limits, coolant loop confirmed, HVIL closed before contactor enable request | `IEC TS 63379:2026`; `REQ-EN-MCS-FUN-01` |
| `UC-EN-MCS-02` | ISO 15118-20/Amd 1 MCS service authorization and >1 MW DC charge | `ECU-EN-ISO15118` EVCC completes TLS 1.3 mTLS and MCS service selection; BMS envelope available | `SWC-EN-MCS-SESS`, `ECU-EN-ISO15118`, `ECU-PT-BMS`, `ECU-PT-HV-JB` | Authorized MCS current ceiling = min(thermal derate, BMS limit, HV-JB rating, EVSE limit); E2E-protected request to HV-JB | `REQ-EN-MCS-FUN-02`, `REQ-EN-MCS-SAF-01` |
| `UC-EN-MCS-03` | Contact-tube or cable overtemperature derate and abort | Thermistor channels diverge or exceed calibrated derate/threshold *(illustrative)* during 3,000 A class transfer | `SWC-EN-MCS-COUPL`, `SWC-EN-MCS-SAFE`, `ECU-EN-COOLP` | Independent channel comparison forces staged current derate; on loss of plausibility or trip threshold, zero current request and hardwired gate-driver disable within FTTI | `REQ-EN-MCS-SAF-02`, `REQ-EN-MCS-PER-01` |
| `UC-EN-MCS-04` | Coolant-loss or HVIL-open emergency termination | Coolant flow/leak loss or HVIL loop interruption mid-session | `SWC-EN-MCS-SAFE`, `ECU-EN-COOLP`, `ECU-PT-HV-JB`, `ECU-SY-SAFE` | Fail-silent gate-driver disable, controlled session close via EVCC, Dem freeze frame with temperatures and flow | `REQ-EN-MCS-SAF-01`, `REQ-EN-MCS-DIA-01` |
| `UC-EN-MCS-05` | On-handle software-interpreted override switch | Operator actuates MCS handle override switch to abort before unplug | `SWC-EN-MCS-COUPL`, `SWC-EN-MCS-SAFE`, `SWC-EN-MCS-SESS` | Software-interpreted switch state validated with debounce and plausibility against lock/proximity; session terminated and current zeroed, no direct unguarded HV cut that arcs across the coupler | CharIN MCS requirement; `REQ-EN-MCS-FUN-03` |
| `UC-EN-MCS-06` | V2X bidirectional MCS service request (programme-gated) | `VAR-HDV-MCS-002`, authorized SECC, BMS discharge envelope and grid-code interlocks valid | `SWC-EN-MCS-SESS`, `ECU-EN-ISO15118`, `ECU-PT-BMS`, `ECU-PT-HV-JB` | Bidirectional MCS setpoint forwarded as a *request*; HV-JB and G4 grid-code/anti-islanding authority remain enforcement points | `REQ-EN-MCS-FUN-04` |
| `UC-EN-MCS-07` | Workshop coupler diagnostics and authenticated calibration | Diagnostic tester on DoIP with `0x29` Authentication passed | `SWC-EN-MCS-DIA`, `ECU-SY-HSM`, `ECU-SY-PKI`, `SWC-EN-MCS-COUPL` | `0x22` DIDs expose derate state, channel temperatures and lock state without secrets; `0x31` offline thermal-channel self-test; `0x2E` coupler calibration writes permitted only under `0x29` | `REQ-EN-MCS-DIA-02`, `REQ-EN-MCS-DIA-03` |

---

## 3. Mandatory Requirement Catalogue (All 8 Types, 29 Rows)

Canonical trace IDs cite D6 domain requirements in [06-energy-charging-thermal.md](../domains/06-energy-charging-thermal.md) and the [D6 web evidence](../web-evidence/06-energy-charging-thermal.md).

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-MCS-FUN-01` | SYS.1 / SWE.1 | The ECU shall validate MCS coupler proximity, lock state, contact-tube/cable temperature channels and coolant presence before issuing a contactor-enable request, and shall withhold that request until `ECU-PT-HV-JB` confirms precharge complete. | Prevent energising an unmated, unlocked or thermally unsafe MCS inlet | ASIL-D *(illustrative)* / P0 | [IEC TS 63379:2026](https://webstore.iec.ch/en/publication/67975) accessed 2026-12-26; `REQ-EN-FUN-001` | HIL plug-in and thermal-channel sweep (`STP-EN-MCS-SYS2`) | `SCN-EN-MCS-01` |
| `REQ-EN-MCS-FUN-02` | SYS.2 / SWE.1 | The ECU shall compute `mcs_current_ceiling` as the minimum of coupler thermal derate, `ECU-PT-BMS` charge envelope, `ECU-PT-HV-JB` rating and off-board EVSE limit, and shall publish it with E2E protection. | Single deterministic current ceiling across vehicle and coupler | ASIL-D *(illustrative)* / P0 | `REQ-EN-FUN-003`; `ECU-PT-BMS`, `ECU-PT-HV-JB` | SIL min-selector and HIL envelope arbitration (`STP-EN-MCS-SYS2`, `UTP-EN-MCS-SWE3`) | `SCN-EN-MCS-02` |
| `REQ-EN-MCS-FUN-03` | SWE.1 / SWE.3 | `SWC-EN-MCS-COUPL` shall interpret the on-handle software-interpreted override switch with debounce and plausibility against lock and proximity state, and shall request controlled session termination without bypassing coupler arcing protection. | CharIN on-handle override requirement without unsafe live unplug | ASIL-D *(illustrative)* / P1 | [CharIN MCS](https://www.charin.global/technology/mcs/) accessed 2026-12-26 | HIL switch fault-injection (`ITP-EN-MCS-SWE2`) | `SCN-EN-MCS-05` |
| `REQ-EN-MCS-FUN-04` | SWE.1 / SWE.3 | Where variant-enabled, the ECU shall forward ISO 15118-20/Amd 1 MCS bidirectional setpoints as *requests* to `ECU-PT-BMS` and `ECU-PT-HV-JB`, subject to G1/G4 grid-code and anti-islanding interlocks. | Standards-ready V2X path with correct authority split | ASIL-B / QM *(illustrative)* / P2 | [ISO 15118-20/Amd 1:2026](https://www.iso.org/standard/87920.html) accessed 2026-12-26; `G-D6-04` | Bidirectional bench interop (`ITP-EN-MCS-SWE2`) | `SCN-EN-MCS-06` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-MCS-PER-01` | SYS.2 / HWE | Coupler temperature channels shall be sampled and cross-checked with a period <= 5 ms *(illustrative)*; detection-to-safe-state FTTI shall be < 20 ms *(illustrative)* from overtemperature, HVIL-open or coolant-loss detection to gate-driver disable. | High-current thermal and shock protection within D6 FTTI class | ASIL-D *(illustrative)* / P0 | `REQ-EN-SAF-001` in D6 domain; [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) accessed 2026-12-26 | Timing trace + HIL fault injection (`STP-EN-MCS-HWE`, `STP-EN-MCS-SYS2`) | `SCN-EN-MCS-03`, `SCN-EN-MCS-04` |
| `REQ-EN-MCS-PER-02` | SWE.2 / SWE.3 | E2E-protected `mcs_current_ceiling`, `hvil_ok` and `derate_state` shall be transmitted on CAN FD with alive counter and timeout supervision; loss of two consecutive valid cycles *(illustrative)* shall trigger local zero-current safe state in `ECU-EN-MCS` and `ECU-PT-HV-JB`. | Detect stale or corrupted current ceiling | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002`; [AUTOSAR CP R24-11 E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 | E2E fault-injection bus test (`ITP-EN-MCS-SWE2`) | `SCN-EN-MCS-02`, `SCN-EN-MCS-04` |
| `REQ-EN-MCS-PER-03` | SYS.2 / SWE.2 | Off-board 1000BASE-T link status shall be supervised with a calibrated link-loss timeout *(illustrative: 100 ms)*; link loss during active transfer shall initiate controlled session close through `ECU-EN-ISO15118` and zero current request locally. | No uncontrolled current after communication loss | ASIL-B *(illustrative)* / P0 | [CharIN MCS](https://www.charin.global/technology/mcs/) accessed 2026-12-26 | Link-loss HIL (`STP-EN-MCS-SYS2`) | `SCN-EN-MCS-02` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-MCS-SAF-01` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent E/E malfunction of `ECU-EN-MCS` from sustaining HV contactor closure or >1 MW DC transfer when HVIL is open, isolation resistance falls below the class-B2 minimum (>= 100 Ohm/V DC, >= 500 Ohm/V AC, 500 Ohm/V combined AC/DC per ISO 6469-3 / UN R100), coolant flow is lost, proximity/lock is invalid, or a coupler thermal trip is latched; safe state = dual-inverted gate-driver disable and zero current request via `ECU-SY-SAFE` / `ECU-PT-HV-JB`, never gated on HPC availability. | HARA: electric shock, thermal hazard and uncontrolled energy release from E/E malfunction | ASIL-D *(illustrative)*, FTTI < 20 ms *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [UN R100 (2024/1955)](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng) accessed 2026-12-26; `REQ-EN-SAF-001` | FTA, DFA per [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), HIL dual-fault injection (`ATP-EN-MCS-SYS1`, `STP-EN-MCS-SYS2`) | `SCN-EN-MCS-03`, `SCN-EN-MCS-04` |
| `REQ-EN-MCS-SAF-02` | SYS.2 / HWE / SWE.1 | `SWC-EN-MCS-COUPL` shall use independent sensing channels for contact-tube and cable temperature with plausibility cross-check; channel disagreement, open-circuit or short-to-supply shall force the safe state rather than selecting the warmer reading. | Single-point sensor fault must not mask overtemperature | ASIL-D *(illustrative)* / P0 | [IEC TS 63379:2026](https://webstore.iec.ch/en/publication/67975) thermal sensing / thermal transport architecture accessed 2026-12-26 | Sensor fault-injection HIL and unit test (`STP-EN-MCS-HWE`, `UTP-EN-MCS-SWE3`) | `SCN-EN-MCS-03` |
| `REQ-EN-MCS-SAF-03` | SYS.2 / SWE.2 | The MCS safety path shall remain functionally and temporally independent of `ECU-EN-ISO15118` HPC availability and of diagnostic sessions; SEooC-FFI assumptions for the HPC EVCC partition and off-board EVSE shall be documented. | Avoid crediting non-ASIL-D comms for HV safety | ASIL-D *(illustrative)* / P0 | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) accessed 2026-12-26 | Architecture FFI audit + HPC reset during charging (`ITP-EN-MCS-SWE2`) | `SCN-EN-MCS-02`, `SCN-EN-MCS-04` |
| `REQ-EN-MCS-SAF-04` | SWE.1 / SWE.3 | `SWC-EN-MCS-SAFE` shall command a hardwired dual-inverted disable to `ECU-PT-HV-JB` on any latched safety fault and shall require a distinct manual service reset after fault clearance; automatic re-enable during a plugged-in session is forbidden. | Prevent oscillation and unintended re-energisation | ASIL-D *(illustrative)* / P0 | `REQ-EN-SAF-001`, `ECU-SY-SAFE` | HIL latch/reset test (`UTP-EN-MCS-SWE3`) | `SCN-EN-MCS-03`, `SCN-EN-MCS-04` |

### 3.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-MCS-SEC-01` | SYS.2 / SWE.1 | The ECU shall accept MCS application-layer messages only from an `ECU-EN-ISO15118` EVCC session with TLS 1.3 mutual X.509 authentication; unauthenticated V2GTP frames, downgrade to TLS 1.2 or plaintext for Amd 1 MCS service shall be rejected with a logged security event. | Prevent rogue EVSE command injection into high-current path | SEC / ASIL-B *(illustrative)* / P0 | [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) `[V2G20-1235]`, `[V2G20-1264]` and [Amd 1:2026](https://www.iso.org/standard/87920.html) accessed 2026-12-26; `REQ-EN-SEC-001` | Downgrade and rogue-EVSE negative test (`STP-EN-MCS-SYS2`, `ITP-EN-MCS-SWE2`) | `SCN-EN-MCS-02` |
| `REQ-EN-MCS-SEC-02` | SYS.2 / SWE.2 | Safety-relevant CAN FD signals (`mcs_current_ceiling`, `hvil_ok`, `derate_state`) shall be SecOC-authenticated, and in-vehicle 1000BASE-T1 traffic shall be MACsec-protected on the zone/HPC segments *(illustrative profile selection)*; diagnostic private keys shall remain in `ECU-SY-HSM` and never appear in DIDs or freeze frames. | Command integrity and key confidentiality | SEC / P0 | `REQ-EN-SEC-002`, `REQ-EN-SEC-003`; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26 | Fuzzing, SecOC/MACsec negative test and secret-leak review (`ITP-EN-MCS-SWE2`) | `SCN-EN-MCS-02`, `SCN-EN-MCS-07` |
| `REQ-EN-MCS-SEC-03` | SWE.2 / SWE.4 | Firmware, coupler thermal calibration tables and MCS service configuration shall be signed with monotonic versions, bound to UN R156 01 series RXSWIN and verified on secure boot; A/B rollback shall restore the last authenticated calibration and shall never downgrade the safety derate curve or TLS policy. | CSMS/SUMS anti-downgrade and calibration integrity | SEC / ASIL-D *(illustrative)* / P0 | `REQ-EN-SEC-004`; UN R155 [2025/5], UN R156 01 series | Rollback and downgrade fault injection (`UTP-EN-MCS-SWE4`) | `SCN-EN-MCS-07` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-MCS-DIA-01` | SWE.1 / SWE.3 | Fault events shall be reported to AUTOSAR Dem with freeze frame (`inlet_t`, `cable_t`, `coolant_flow`, `hvil_ok`, `derate_state`, `mcs_current_ceiling`, `session_state`) readable via UDS `0x19` over DoIP; no secrets or billing data shall be stored in freeze frames. | Field diagnosability for >1 MW faults without secret leakage | QM / ASIL-D *(illustrative)* / P1 | `REQ-EN-DIA-001`, [AUTOSAR CP R24-11 Dem](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) accessed 2026-12-26 | UDS `0x19` bench test (`ITP-EN-MCS-SWE2`) | `SCN-EN-MCS-03`, `SCN-EN-MCS-04` |
| `REQ-EN-MCS-DIA-02` | SWE.1 / SWE.2 | `0x22` DID readout shall expose `session_state`, `inlet_t`, `cable_t`, `coolant_flow`, `derate_state`, `lock_state`, `override_state` and `mcs_service_id`; `0x31` shall support bounded offline thermistor-channel and thermal-model self-tests with the coupler de-energised. | Workshop and end-of-line coupler validation | QM / P2 | `REQ-EN-DIA-002` | DID/RID conformance (`STP-EN-MCS-SYS2`) | `SCN-EN-MCS-07` |
| `REQ-EN-MCS-DIA-03` | SWE.1 / SWE.2 | Coupler calibration writes (`0x2E`), safety-derate threshold changes and diagnostic trust-store maintenance shall require UDS `0x29` Authentication with HSM-backed challenge-response in extended diagnostic session; `0x27` SecurityAccess shall be restricted to rate-limited legacy non-safety reads and shall not be the sole gate for safety calibration writes *(ISO 14229-1:2026)*. | Explicit diagnostic privilege boundary for safety calibration | SEC / ASIL-D *(illustrative)* / P0 | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) accessed 2026-12-26 | Negative authentication and privilege-escalation test (`ITP-EN-MCS-SWE2`) | `SCN-EN-MCS-07` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-MCS-CFG-01` | DOM / SYS.2 | `VAR-HDV-MCS-001` shall enable the IEC TS 63379:2026 coupler safety path, liquid-cooled cable thermal model and Amd 1 MCS service; `VAR-HDV-MCS-002` shall additionally enable automated-charging readiness and programme-gated V2X bidirectional MCS; `VAR-CVAN-001` shall disable MCS and retain CCS via `ECU-EN-CCM` *(assumption)*. | Variant and certification gating | QM / ASIL-D *(illustrative)* / P0 | `REQ-EN-CFG-001..003`; [Vehicle variants](../../01b-vehicle-variants/README.md); [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 | Variant matrix build (`ATP-EN-MCS-DOM`) | `SCN-EN-MCS-01`, `SCN-EN-MCS-06` |
| `REQ-EN-MCS-CFG-02` | SYS.2 / SWE.2 | Coupler type (thermal sensing only vs thermal transport and thermal sensing per IEC TS 63379:2026 4.100), cable length/derate table, LV supply domain (12 V / 24 V) and regional MCS service parameters shall be variant-coded with CRC and monotonic version. | Prevent incompatible cable/coupler derate assumptions | ASIL-D *(illustrative)* / P0 | [IEC TS 63379:2026](https://webstore.iec.ch/en/publication/67975) accessed 2026-12-26; `REQ-EN-CFG-004` | Coding matrix build and CRC fault injection (`STP-EN-MCS-SYS2`, `UTP-EN-MCS-SWE4`) | `SCN-EN-MCS-02`, `SCN-EN-MCS-07` |
| `REQ-EN-MCS-CFG-03` | SWE.1 / SWE.2 | Invalid, missing or downgraded coupler calibration, variant coding or RXSWIN shall inhibit MCS contactor enable and publish a configuration DTC; fallback shall be fail-silent, never an uncooled default current ceiling. | Prevent unsafe calibration activation after service or OTA | ASIL-D *(illustrative)* / P0 | `REQ-EN-CFG-004`, `REQ-EN-MCS-SEC-03` | Config corruption injection (`UTP-EN-MCS-SWE4`) | `SCN-EN-MCS-07` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-MCS-IF-01` | SYS.2 / HWE | The ECU shall terminate the off-board 1000BASE-T Ethernet communication interface of the MCS coupler and forward authenticated V2GTP/IPv6 frames over 1000BASE-T1 TSN to `ECU-EN-ISO15118`, with link-status supervision and no TLS termination in the inlet controller. | Standards-compliant CharIN MCS Ethernet + ISO/IEC 15118-20 layering | ASIL-B *(illustrative)* / P0 | [CharIN MCS](https://www.charin.global/technology/mcs/) accessed 2026-12-26; `REQ-EN-IF-004` | Link and frame-forwarding bench (`STP-EN-MCS-HWE`) | `SCN-EN-MCS-02` |
| `REQ-EN-MCS-IF-02` | SYS.2 / HWE | The ECU shall acquire redundant contact-tube and cable temperature channels, proximity/lock feedback, coolant flow/temperature and the on-handle override switch via IEC TS 63379:2026-compliant inlet pins, with open-circuit/short-circuit diagnostics on every channel. | Coupler and cable thermal certification basis | ASIL-D *(illustrative)* / P0 | [IEC TS 63379:2026](https://webstore.iec.ch/en/publication/67975) accessed 2026-12-26 | Electrical sensor bench (`STP-EN-MCS-HWE`) | `SCN-EN-MCS-01`, `SCN-EN-MCS-03` |
| `REQ-EN-MCS-IF-03` | SYS.2 / SWE.2 | CAN FD signals (`mcs_current_ceiling`, `hvil_ok`, `derate_state`, `coolant_ok`) shall carry E2E CRC + sequence counter and SecOC authentication; `ECU-PT-HV-JB`, `ECU-SY-SAFE` and `ECU-PT-BMS` shall apply local zero-current fallback on supervision loss; SOME/IP services over 1000BASE-T1 shall use gPTP timebase and Service Discovery. | Detect stale or spoofed high-current requests | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002`, `REQ-EN-IF-003`; [AUTOSAR CP R24-11 E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 | E2E/SecOC/SOME/IP-SD conformance (`ITP-EN-MCS-SWE2`) | `SCN-EN-MCS-02`, `SCN-EN-MCS-04` |
| `REQ-EN-MCS-IF-04` | SYS.2 / HWE | Hardwired HVIL and dual-inverted gate-driver disable lines shall connect `ECU-EN-MCS` to `ECU-PT-HV-JB` and `ECU-SY-SAFE` independently of CAN FD and Ethernet; isolation resistance status shall be consumed from `ECU-EN-IMD` with E2E supervision. | Independent safety channel to meet FTTI | ASIL-D *(illustrative)* / P0 | `REQ-EN-SAF-001`; [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) `G-D6-09` | Hardwired fault-injection bench (`STP-EN-MCS-HWE`) | `SCN-EN-MCS-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-MCS-ENV-01` | HWE | The MCS inlet, cable assembly and controller shall satisfy UN R10 07 series conducted/radiated emission and immunity while >1 MW DC charging is active, including coupling onto the HV and LV harnesses *(assumption on exact test configuration)*. | Type-approval EMC for megawatt charging | QM / P0 | [UN R10 07 series, EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) accessed 2026-12-26; `REQ-EN-ENV-001` | EMC chamber with high-current cable rig (`STP-EN-MCS-HWE`) | `SCN-EN-MCS-02`, `SCN-EN-MCS-03` |
| `REQ-EN-MCS-ENV-02` | HWE | Inlet electronics shall withstand ISO 16750-2:2023 LV transients and ISO 16750-4:2023 climatic loads for underbody/inlet mounting *(assumption)* without loss of hardwired safe-state output. | Electrical and climatic robustness at charge port | QM / ASIL-D *(illustrative)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [ISO 16750-4:2023](https://www.iso.org/standard/77580.html) accessed 2026-12-26; `REQ-EN-ENV-002`, `REQ-EN-ENV-004` | Transient and climatic bench (`STP-EN-MCS-HWE`) | `SCN-EN-MCS-03`, `SCN-EN-MCS-04` |
| `REQ-EN-MCS-ENV-03` | SYS.2 / HWE | Coupler current derate shall follow the IEC TS 63379:2026 thermal sensing or thermal transport and thermal sensing architecture; coolant-temperature and coolant-flow limits shall be calibrated against the certified cable assembly thermal model *(illustrative thresholds pending supplier data)*. | Prevent contact-tube and cable insulation overheating at 3,000 A class | ASIL-D *(illustrative)* / P0 | [IEC TS 63379:2026](https://webstore.iec.ch/en/publication/67975) accessed 2026-12-26; [CharIN MCS](https://www.charin.global/technology/mcs/) accessed 2026-12-26; `REQ-EN-ENV-003` | Thermal chamber and coolant-loss HIL (`STP-EN-MCS-HWE`) | `SCN-EN-MCS-03` |
| `REQ-EN-MCS-ENV-04` | HWE / SYS.2 | The coupler and cable assembly shall satisfy touch-safe and NRTL certification basis referenced by CharIN MCS (UL 2251) *(assumption on final regional certification mapping)*, and unmated live parts shall de-energize to <= 60 V DC or <= 0.2 J per D6 HV safety baseline. | Touch safety and energy-limited accessible parts | ASIL-D *(illustrative)* / P0 | [CharIN MCS](https://www.charin.global/technology/mcs/) accessed 2026-12-26; `REQ-EN-SAF-001` | Certification review + HIL unplug energy measurement (`ATP-EN-MCS-SYS1`, `STP-EN-MCS-HWE`) | `SCN-EN-MCS-01`, `SCN-EN-MCS-05` |

---

## 4. V-Model Chain and Paired Test Artefacts

Development and test artefacts use the Spec Kit + `spec-kit-v-model` ID schema (`REQ`/`HAZ`/`SYS`/`ARCH`/`MOD` paired with `ATP`/`STP`/`ITP`/`UTP`). Each exit gate carries `**Status**: Approved`; the `Implements`-directive guard forbids a requirement without a paired test and vice versa.

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-EN-MCS-DOM-001`, `HAZ-EN-MCS-001` | Vehicle-level MCS function, `VAR-HDV-MCS-001`/`002` and `VAR-CVAN-001` applicability, IEC TS 63379:2026 and CharIN envelope, role split vs `ECU-EN-CCM`/`ECU-EN-OBC`/`ECU-EN-ISO15118` | `ATP-EN-MCS-DOM-001` | Vehicle acceptance: >1 MW depot charge, coupler touch-safe/NRTL basis, HIL unplug energy, EMC | `ECU-EN-MCS`, `UC-EN-MCS-01..07` | G0→G1 |
| `SYS.1` | `REQ-EN-MCS-SYS1-001` | Customer-visible `UC-EN-MCS-01..07`, Safety Goal against E/E-caused uncontrolled HV energy or coupler overtemperature, ISO 26262 scope statement | `ATP-EN-MCS-SYS1-001` | Vehicle HARA acceptance, plug/unplug, handle override, bidirectional request gating | `REQ-EN-MCS-FUN-01..04`, `REQ-EN-MCS-SAF-01` | G1 |
| `SYS.2` | `SYS-EN-MCS-001`, `HAZ-EN-MCS-002` | Allocation to `EDGE-LOCAL` G1 inlet controller, G3 EVCC partner, G4 independent shutdown, TSR, FTTI < 20 ms *(illustrative)*, thermal/HVIL/coolant architecture | `STP-EN-MCS-SYS2-001` | HIL/interoperability: min-selector ceiling, thermal trip, coolant loss, HVIL open, link loss, TLS downgrade negative test | All `REQ-EN-MCS-*` | G2 |
| `HWE` | `ARCH-EN-MCS-HW-001` | ASIL-D lockstep MCU, redundant thermistor/ADC channels, hardwired dual-inverted disable, 1000BASE-T / 1000BASE-T1 PHYs, ISO 16750 and UN R10 margins | `STP-EN-MCS-HWE-001` | Bench: sensor open/short, transient, climatic, EMC with high-current rig, hardwired FTTI measurement | `REQ-EN-MCS-IF-01..04`, `REQ-EN-MCS-PER-01`, `REQ-EN-MCS-ENV-01..04` | G2 |
| `SWE.1` | `REQ-EN-MCS-SWE1-001` | SSR for proximity/lock, dual-channel thermal derate, min-selector ceiling, HVIL/isolation/coolant interlock, MCS service adapter, Dem/UDS `0x29`, calibration CRC | `STP-EN-MCS-SWE1-001` | SIL requirement verification with boundary thermal, sensor-fault, E2E-loss and UDS stimulus | `REQ-EN-MCS-FUN-*`, `REQ-EN-MCS-SAF-*`, `REQ-EN-MCS-SEC-*`, `REQ-EN-MCS-DIA-*` | G3 |
| `SWE.2` | `ARCH-EN-MCS-SW-001` | AUTOSAR CP ASIL-D partitioning, 4-SWC architecture, E2E/SecOC, SOME/IP gateway, hardwired safety output, DoIP/Dcm/Dem, HSM interface | `ITP-EN-MCS-SWE2-001` | SIL/bus integration: RTE wiring, E2E/SecOC, TLS downgrade rejection, `0x19`/`0x22`/`0x27`/`0x29`/`0x31`, FFI and HPC-reset check | `ARCH-EN-MCS-SW-001`, `REQ-EN-MCS-IF-01..04` | G3 |
| `SWE.3` | `MOD-EN-MCS-001` | Runnable and state-machine contracts, bounded min-selector and thermal table lookup, sensor plausibility, debounce, return codes and fail-safe branches | `UTP-EN-MCS-SWE3-001` | Unit test: thermistor boundary/disagreement, stale E2E, override debounce, latch/reset, stubbed HSM and Dem | `MOD-EN-MCS-001`, all 4 SWCs | G4 |
| `SWE.4` | `MOD-EN-MCS-002` | Static-allocation MISRA C:2025 / CERT C constructs for safety derate and interlock, bounded loops, explicit initialisation, no dynamic allocation, no secret retention | `UTP-EN-MCS-SWE4-001` | Static analysis, MC/DC structural coverage *(illustrative target: 100 % DC/100 % MC/DC for ASIL-D safety path)*, stack/WCET and calibration downgrade check | `MOD-EN-MCS-002`, `REQ-EN-MCS-SAF-02`, `REQ-EN-MCS-SEC-03` | G5 |

**Traceability witness:** `REQ-EN-MCS-DOM-001` → `REQ-EN-MCS-SYS1-001` → `SYS-EN-MCS-001` → `REQ-EN-MCS-SWE1-001` → `ARCH-EN-MCS-SW-001` → `MOD-EN-MCS-001` → `MOD-EN-MCS-002`, mirrored 1:1 by `ATP`/`STP`/`ITP`/`UTP` rows above; D6 slices recorded in the repository traceability matrix. **Status**: Approved *(pending OEM HARA/TARA, IEC TS 63379:2026 coupler supplier thermal model and MCS EVSE interoperability evidence)*.

**Implements directives:** `REQ-EN-MCS-SYS1-001` **Implements**: `REQ-EN-MCS-DOM-001`, `HAZ-EN-MCS-001`; `SYS-EN-MCS-001` **Implements**: `REQ-EN-MCS-SYS1-001`, `HAZ-EN-MCS-002`; `ARCH-EN-MCS-HW-001` **Implements**: `SYS-EN-MCS-001`, `HAZ-EN-MCS-002`; `REQ-EN-MCS-SWE1-001` **Implements**: `SYS-EN-MCS-001`; `ARCH-EN-MCS-SW-001` **Implements**: `REQ-EN-MCS-SWE1-001`; `MOD-EN-MCS-001` **Implements**: `ARCH-EN-MCS-SW-001`; `MOD-EN-MCS-002` **Implements**: `MOD-EN-MCS-001`. Paired test directives: `ATP-EN-MCS-DOM-001` / `ATP-EN-MCS-SYS1-001`, `STP-EN-MCS-SYS2-001` / `STP-EN-MCS-HWE-001` / `STP-EN-MCS-SWE1-001`, `ITP-EN-MCS-SWE2-001`, `UTP-EN-MCS-SWE3-001` / `UTP-EN-MCS-SWE4-001` each **Implements** the sibling development artefact at the same level. **Status**: Approved.

---

## 5. Software Architecture, Power/Signal Path and Mode Logic (SWE.2 / SWE.3)

```mermaid
flowchart TD
    subgraph EDGE["EDGE-LOCAL MCS Inlet Controller AUTOSAR CP ASIL-D"]
        COUPL["SWC-EN-MCS-COUPL: proximity lock thermistors override"]
        SAFE["SWC-EN-MCS-SAFE: HVIL isolation coolant interlock"]
        SESS["SWC-EN-MCS-SESS: 1000BASE-T link and MCS service adapter"]
        DIA["SWC-EN-MCS-DIA: UDS Dem and calibration"]
    end
    subgraph PLAT["Platform and Safety Peripherals"]
        ADC["Redundant ADC and thermistor diagnostics"]
        HW["Dual-inverted hardwired disable and HVIL loop"]
        CRY["HSM secure boot and SecOC"]
        DEM["Dem and FiM"]
        DCM["Dcm and DoIP UDS"]
        NVM["NvM authenticated calibration and RXSWIN"]
    end
    subgraph EXT["External Authorities"]
        EVCC["ECU-EN-ISO15118 EVCC TLS 1.3 mTLS"]
        HVJB["ECU-PT-HV-JB and G4 ECU-SY-SAFE"]
        BMS["ECU-PT-BMS"]
    end
    COUPL --> ADC
    COUPL --> SAFE
    SESS --> EVCC
    SESS --> SAFE
    DIA --> DCM
    DIA --> DEM
    DIA --> NVM
    COUPL --> DEM
    SAFE --> HW
    SAFE --> CRY
    SAFE --> HVJB
    COUPL --> BMS
    DCM --> DIA
    BMS --> COUPL
```

```mermaid
flowchart TD
    THERM["Contact tube and cable temperature channels"] --> PL{"Dual-channel plausibility OK"}
    PL -->|"no"| SAFE["Fail safe: zero current ceiling and hardwired disable"]
    PL -->|"yes"| COOL{"Coolant flow and isolation OK"}
    COOL -->|"no"| SAFE
    COOL -->|"yes"| LINK{"Authenticated EVCC MCS session active"}
    LINK -->|"no"| ZERO["Current ceiling zero and contactor enable inhibited"]
    LINK -->|"yes"| MIN["mcs_current_ceiling = min of thermal BMS HVJB EVSE"]
    MIN --> RANGE{"Within coupler IEC TS 63379 class"}
    RANGE -->|"no"| SAFE
    RANGE -->|"yes"| ENABLE["E2E and SecOC request to ECU-PT-HV-JB"]
    HVIL{"HVIL or override or lock invalid"} -->|"yes"| SAFE
```

```mermaid
stateDiagram-v2
    [*] --> UNPLUGGED
    state "UNPLUGGED: no MCS coupler and IG_OFF" as UNPLUGGED
    state "PRECHECK: proximity lock thermistor coolant and config CRC" as PRECHECK
    state "HANDSHAKE: 1000BASE-T link and EVCC Amd 1 MCS service" as HANDSHAKE
    state "PRECHARGE: HV-JB precharge and isolation check" as PRECHARGE
    state "TRANSFER: derated >1 MW DC or programme-gated V2X" as TRANSFER
    state "DERATE: staged current reduction on thermal rise" as DERATE
    state "SAFE_STOP: gate-driver disable and zero current ceiling" as SAFE_STOP
    state "SERVICE: authenticated 0x29 calibration and offline self-test" as SERVICE
    UNPLUGGED --> PRECHECK: "proximity AND lock_state valid"
    PRECHECK --> SAFE_STOP: "config_crc_invalid OR temp_channel_fault OR coolant_fault"
    PRECHECK --> HANDSHAKE: "precheck_pass"
    HANDSHAKE --> SAFE_STOP: "link_loss OR auth_denied OR tls_downgrade"
    HANDSHAKE --> PRECHARGE: "mcs_service_authorized AND hvil_ok"
    PRECHARGE --> SAFE_STOP: "isolation_below_limit OR precharge_timeout"
    PRECHARGE --> TRANSFER: "hvjb_precharge_done"
    TRANSFER --> DERATE: "inlet_t approaches derate threshold"
    DERATE --> TRANSFER: "temperature recovered"
    DERATE --> SAFE_STOP: "thermal_trip OR channel_disagreement"
    TRANSFER --> SAFE_STOP: "hvil_open OR coolant_loss OR override_active OR unplug"
    SAFE_STOP --> SERVICE: "IG_OFF AND 0x29_authentication_passed"
    SERVICE --> PRECHECK: "calibration_crc_verified"
    SAFE_STOP --> UNPLUGGED: "manual_service_reset AND cable_removed"
```

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-EN-MCS-COUPL` — Coupler Sensing, Proximity/Lock and Thermal Derate

**Responsibility:** acquires IEC TS 63379:2026 contact-tube and cable temperature channels, proximity and lock feedback, coolant presence and the software-interpreted on-handle override switch; computes the coupler thermal current-derate ceiling with independent-channel plausibility; fails silent to zero current on any channel fault. AUTOSAR CP / ASIL-D *(illustrative)* on `EDGE-LOCAL`. **Interface contract:** `Inlet_Temp_Ch[]`, `Cable_Temp_Ch[]`, `Proximity_State`, `Lock_State`, `Override_State` inputs from ADC/DIO; `THC_Thermal_Ceiling`, `Coupler_Ready`, `Derate_State` outputs to `SWC-EN-MCS-SAFE` and `SWC-EN-MCS-SESS`; Dem events via `SWC-EN-MCS-DIA`; calibration table from NvM with CRC.

```mermaid
flowchart TD
    ADC["Redundant ADC thermistor and DIO inputs"] --> DEB["Debounce and open short diagnostics"]
    DEB --> PL{"Dual-channel plausibility OK"}
    PL -->|"no"| FAIL["Fail safe: THC_Thermal_Ceiling zero and Coupler_Ready false"]
    PL -->|"yes"| TAB["CRC-checked derate table lookup"]
    TAB --> LOCK{"Proximity lock and override valid"}
    LOCK -->|"no"| FAIL
    LOCK -->|"yes"| DER["Compute THC_Thermal_Ceiling and Derate_State"]
    DER --> TRIP{"Temperature above calibrated trip"}
    TRIP -->|"yes"| FAIL
    TRIP -->|"no"| OUT["Publish E2E thermal ceiling"]
```

```mermaid
flowchart TD
    SUP["Supply and sensor channels initialized"] --> OPEN{"Any thermistor open circuit"}
    OPEN -->|"yes"| SAFE["Fail safe: zero ceiling and Dem sensor DTC"]
    OPEN -->|"no"| SHORT{"Any channel short to supply or ground"}
    SHORT -->|"yes"| SAFE
    SHORT -->|"no"| DIFF{"Channel delta within calibrated tolerance"}
    DIFF -->|"no"| SAFE
    DIFF -->|"yes"| CAL{"Derate table CRC valid"}
    CAL -->|"no"| SAFE
    CAL -->|"yes"| OVR{"Override switch plausibility with lock"}
    OVR -->|"no"| SAFE
    OVR -->|"yes"| PASS["Allow min-selector to include thermal ceiling"]
```

```mermaid
sequenceDiagram
    participant HW as "MCS inlet sensors and override switch"
    participant COUPL as "SWC-EN-MCS-COUPL"
    participant SAFE as "SWC-EN-MCS-SAFE"
    participant DIA as "SWC-EN-MCS-DIA"
    participant COOLP as "ECU-EN-COOLP"
    HW->>COUPL: "inlet_t_chA inlet_t_chB cable_t proximity lock override"
    COUPL->>COUPL: "Open short plausibility and debounce"
    alt "channel disagreement or thermal trip"
        COUPL->>SAFE: "THC_Thermal_Ceiling zero and Coupler_Ready false"
        COUPL->>DIA: "Dem coupler thermal or sensor fault"
        SAFE->>COOLP: "Coolant boost request subject to safe state"
    else "valid channels"
        COUPL->>COUPL: "CRC table lookup and derate calculation"
        COUPL->>SAFE: "THC_Thermal_Ceiling Derate_State"
    end
```

**MISRA C:2025 / CERT C-oriented safety derate snippet (SWE.4, `MOD-EN-MCS-002`):**

```c
/* Bounded, static-allocation min-selector for MCS coupler thermal ceiling.
   MISRA C:2025 / CERT C: no dynamic memory, bounded loops, explicit init,
   single return, fail-safe zero on any invalid channel or CRC state. */
#include <stdint.h>
#include <stdbool.h>

#define MCS_THC_CH_MAX 4U

typedef struct {
    uint16_t ceiling_a;       /* channel A ceiling in deciampere */
    uint16_t ceiling_b;       /* channel B ceiling in deciampere */
    bool ch_a_valid;
    bool ch_b_valid;
    bool crc_ok;
    bool lock_ok;
} McsCouplerInput;

uint16_t Mcs_CalcCouplerCeiling(const McsCouplerInput *in, uint16_t bms_ceiling)
{
    uint16_t ceiling = 0U;                  /* fail-safe default: zero current */
    uint16_t diff = 0U;
    uint16_t tol = 50U;                     /* (illustrative) 5.0 A channel tolerance */

    if ((in != NULL) && in->crc_ok && in->lock_ok &&
        in->ch_a_valid && in->ch_b_valid) {
        if (in->ceiling_a >= in->ceiling_b) {
            diff = (uint16_t)(in->ceiling_a - in->ceiling_b);
        } else {
            diff = (uint16_t)(in->ceiling_b - in->ceiling_a);
        }
        if (diff <= tol) {
            ceiling = in->ceiling_b;        /* conservative lower channel */
            if (ceiling > bms_ceiling) {
                ceiling = bms_ceiling;
            }
        }
    }
    return ceiling;
}
```

### 6.2 `SWC-EN-MCS-SAFE` — HVIL, Isolation and Contactor Interlock Supervisor

**Responsibility:** supervises hardwired HVIL, validated `ECU-EN-IMD` isolation resistance, coolant interlock, BMS/HV-JB E2E signals and `SWC-EN-MCS-COUPL` readiness; commands the dual-inverted hardwired gate-driver disable with FTTI < 20 ms *(illustrative)*; latches safe state until a distinct service reset. AUTOSAR CP / ASIL-D *(illustrative)*, independent G4 interface. **Interface contract:** `HVIL_Raw`, `Isol_R_Ohm_Per_V`, `Coolant_Ok`, `THC_Thermal_Ceiling`, `mcs_current_ceiling` outputs; `Safe_Disable_H` / `Safe_Disable_L` hardwired outputs to `ECU-PT-HV-JB` and `ECU-SY-SAFE`; Dem events.

```mermaid
flowchart TD
    IN["HVIL isolation coolant thermal and E2E inputs"] --> LATCH{"Safety fault previously latched"}
    LATCH -->|"yes"| DIS["Dual-inverted hardwired disable and zero ceiling"]
    LATCH -->|"no"| HVIL{"HVIL closed and lock valid"}
    HVIL -->|"no"| DIS
    HVIL -->|"yes"| ISO{"Isolation >= 100 Ohm per V DC and coolant OK"}
    ISO -->|"no"| DIS
    ISO -->|"yes"| E2E{"CAN FD E2E and SecOC valid"}
    E2E -->|"no"| DIS
    E2E -->|"yes"| CLR{"THC_Thermal_Ceiling > 0"}
    CLR -->|"no"| DIS
    CLR -->|"yes"| EN["Enable contactor request path"]
    DIS --> RESET{"IG_OFF and manual service reset"}
    RESET -->|"no"| DIS
    RESET -->|"yes"| IN
```

```mermaid
flowchart TD
    FAULT["Any ASIL-D fault: thermal HVIL isolation coolant E2E"] --> HW["Assert dual-inverted Safe_Disable_H and Safe_Disable_L"]
    HW --> ZERO["Broadcast mcs_current_ceiling zero over E2E CAN FD"]
    ZERO --> LATCH["Latch fault and write Dem freeze frame"]
    LATCH --> RES{"Manual service reset with IG_OFF and fault cleared"}
    RES -->|"no"| HW
    RES -->|"yes"| REC["Release latch only after precheck pass"]
```

```mermaid
sequenceDiagram
    participant IMD as "ECU-EN-IMD"
    participant COUPL as "SWC-EN-MCS-COUPL"
    participant SAFE as "SWC-EN-MCS-SAFE"
    participant HVJB as "ECU-PT-HV-JB and G4 ECU-SY-SAFE"
    participant DIA as "SWC-EN-MCS-DIA"
    IMD->>SAFE: "isol_r_ohm_per_v and imd_status"
    COUPL->>SAFE: "THC_Thermal_Ceiling Derate_State"
    alt "isolation below limit OR HVIL open OR thermal fault OR E2E loss"
        SAFE->>HVJB: "Hardwired Safe_Disable_H L within FTTI"
        SAFE->>HVJB: "E2E mcs_current_ceiling zero"
        SAFE->>DIA: "Latched DTC and freeze frame"
    else "all interlocks valid"
        SAFE->>HVJB: "E2E contactor_enable_request with ceiling"
    end
```

### 6.3 `SWC-EN-MCS-SESS` — MCS Link and ISO 15118-20/Amd 1 Service Adapter

**Responsibility:** terminates the off-board 1000BASE-T Ethernet link on the MCS communication pins, supervises link status, forwards authenticated V2GTP/IPv6 frames over 1000BASE-T1 TSN to `ECU-EN-ISO15118`, maps Amd 1 MCS service authorization and charge-loop setpoints to the local min-selector and BMS/HV-JB requests, and rejects unauthenticated or downgraded frames. AUTOSAR CP/AP gateway / ASIL-B *(illustrative)*. **Interface contract:** `Eth_Offboard_Link`, `V2GTP_Frame` to/from `ECU-EN-ISO15118`; `Mcs_Auth_State`, `Evse_Limit`, `Bpt_Request` from EVCC; `Mcs_Active`, `Evse_Limit` to `SWC-EN-MCS-SAFE` and BMS; Dem security events.

```mermaid
flowchart TD
    LINK["Off-board 1000BASE-T link and V2GTP frames"] --> AUTH{"EVCC TLS 1.3 mTLS MCS service authorized"}
    AUTH -->|"no"| REJ["Reject frames and log security event"]
    AUTH -->|"yes"| LIM{"EVSE current and voltage within IEC TS 63379 class"}
    LIM -->|"no"| REJ
    LIM -->|"yes"| FWD["Forward Evse_Limit to local min-selector"]
    FWD --> LOSS{"Link loss or session close"}
    LOSS -->|"yes"| CLOSE["Zero ceiling and request EVCC controlled close"]
    LOSS -->|"no"| RUN["Publish Mcs_Active and Bpt_Request if variant enabled"]
```

```mermaid
flowchart TD
    RX["Inbound V2GTP frame"] --> TLS{"Authenticated EVCC session active"}
    TLS -->|"no"| DROP["Drop frame and Dem security DTC"]
    TLS -->|"yes"| SVC{"Amd 1 MCS service selected"}
    SVC -->|"no"| DENY["Reject unsupported service and close session"]
    SVC -->|"yes"| BPT{"Bidirectional request and VAR-HDV-MCS-002 enabled"}
    BPT -->|"yes"| CHK{"G4 grid-code and BMS discharge interlocks OK"}
    CHK -->|"no"| DENY
    CHK -->|"yes"| PASS["Forward Bpt_Request to BMS and HV-JB"]
    BPT -->|"no"| FWD["Forward DC charge setpoint as request"]
```

```mermaid
sequenceDiagram
    participant EVSE as "Off-board MCS EVSE and SECC"
    participant SESS as "SWC-EN-MCS-SESS"
    participant EVCC as "ECU-EN-ISO15118 EVCC"
    participant SAFE as "SWC-EN-MCS-SAFE"
    EVSE->>SESS: "1000BASE-T link and V2GTP frames"
    SESS->>EVCC: "Authenticated V2GTP over 1000BASE-T1 TSN"
    EVCC-->>SESS: "MCS service authorized Evse_Limit"
    alt "mTLS failed or TLS downgrade or unsupported service"
        SESS->>SAFE: "Mcs_Auth_State DENIED and zero ceiling"
        SESS->>EVSE: "Controlled session close"
    else "authorized"
        SESS->>SAFE: "Evse_Limit and Mcs_Active"
        SAFE-->>SESS: "mcs_current_ceiling granted"
        SESS->>EVCC: "Charge loop status and BPT request if enabled"
    end
```

### 6.4 `SWC-EN-MCS-DIA` — Diagnostics, UDS Privilege Boundary and Calibration

**Responsibility:** reports Dem events with freeze frames, exposes `0x22` DIDs and bounded `0x31` offline self-tests, enforces `0x29` Authentication for `0x2E` coupler calibration and trust-store writes while rate-limiting legacy `0x27` SecurityAccess, and validates signed calibration with monotonic version and RXSWIN on boot. AUTOSAR CP / QM + SEC *(illustrative)*. **Interface contract:** `Dcm` and `Dem` BSW interfaces, `ECU-SY-HSM` challenge-response, `ECU-SY-PKI` trust store, NvM authenticated calibration block, `Calibration_Crc` to `SWC-EN-MCS-COUPL`.

```mermaid
flowchart TD
    REQ["UDS request over DoIP"] --> SVC{"Service ID"}
    SVC -->|"0x19 0x22"| READ["Read DTC and DID snapshot without secrets"]
    SVC -->|"0x27"| LEG["Legacy SecurityAccess rate-limited non-safety only"]
    SVC -->|"0x2E 0x31_write"| AUTH{"0x29 Authentication passed"}
    AUTH -->|"no"| NRC["NRC 0x33 and security event"]
    AUTH -->|"yes"| VER{"Signature monotonic version and RXSWIN OK"}
    VER -->|"no"| NRC
    VER -->|"yes"| WRITE["Store CRC calibration or run bounded offline self-test"]
    READ --> OUT["Dcm response"]
    LEG --> OUT
    NRC --> OUT
    WRITE --> OUT
```

```mermaid
flowchart TD
    BOOT["Secure boot"] --> SIG{"Calibration and coding signature valid"}
    SIG -->|"no"| INH["Inhibit MCS contactor enable and set config DTC"]
    SIG -->|"yes"| MON{"Monotonic version >= stored version"}
    MON -->|"no"| INH
    MON -->|"yes"| CRC{"Derate table and variant CRC OK"}
    CRC -->|"no"| INH
    CRC -->|"yes"| OK["Publish Calibration_Crc_OK to COUPL and SAFE"]
```

```mermaid
sequenceDiagram
    participant TST as "Diagnostic tester"
    participant DCM as "Dcm over DoIP"
    participant DIA as "SWC-EN-MCS-DIA"
    participant HSM as "ECU-SY-HSM"
    participant COUPL as "SWC-EN-MCS-COUPL"
    TST->>DCM: "0x29 Authentication request"
    DCM->>DIA: "Authenticate"
    DIA->>HSM: "Verify challenge response"
    HSM-->>DIA: "Authenticated or failed"
    alt "authenticated"
        TST->>DCM: "0x2E write coupler derate table"
        DCM->>DIA: "Write calibration with version and RXSWIN"
        DIA->>DIA: "Verify signature monotonic version and CRC"
        DIA->>COUPL: "Calibration_Crc_OK and updated table"
        TST->>DCM: "0x31 bounded offline thermistor self-test"
        DCM-->>TST: "Self-test result"
        TST->>DCM: "0x22 DID session_state inlet_t cable_t derate_state"
        DCM-->>TST: "DID data without secrets"
    else "failed"
        DCM-->>TST: "NRC 0x33 and rate-limit timer"
    end
```

---

## 7. Central DTC / UDS Matrix and Calibration Ledger

All DTC numbers, DID/RID values, thresholds and timers below are *(illustrative)* placeholders to be mapped to OEM numeric identifiers during `SYS.2`, except where quoted from a cited standard.

| DTC placeholder | Fault condition | Detection SWC | Reaction / safe state | UDS service | Severity |
|---|---|---|---|---|---|
| `DTC-EN-MCS-01` | Coupler thermistor channel open, short or plausibility disagreement | `SWC-EN-MCS-COUPL` | Zero thermal ceiling, `Coupler_Ready false`, hardwired disable if active | `0x19`, `0x22` DID `F5A1` | ASIL-D *(illustrative)* / P0 |
| `DTC-EN-MCS-02` | Contact-tube or cable overtemperature trip (IEC TS 63379:2026 thermal architecture) | `SWC-EN-MCS-COUPL` | Zero current ceiling, latched safe stop, coolant boost request | `0x19`, `0x22` DID `F5A1` | ASIL-D *(illustrative)* / P0 |
| `DTC-EN-MCS-03` | HVIL open, lock invalid or proximity invalid during transfer | `SWC-EN-MCS-SAFE` | Dual-inverted hardwired gate-driver disable within FTTI | `0x19`, `0x22` DID `F5A2` | ASIL-D *(illustrative)* / P0 |
| `DTC-EN-MCS-04` | Isolation resistance below class-B2 minimum or `ECU-EN-IMD` status fault | `SWC-EN-MCS-SAFE` | Hardwired disable, controlled EVCC session close | `0x19`, `0x22` DID `F5A2` | ASIL-D *(illustrative)* / P0 |
| `DTC-EN-MCS-05` | Coolant flow/temperature interlock loss or coolant pump/valve fault | `SWC-EN-MCS-SAFE` / `ECU-EN-COOLP` | Staged derate then zero ceiling and hardwired disable | `0x19`, `0x22` DID `F5A3` | ASIL-D *(illustrative)* / P0 |
| `DTC-EN-MCS-06` | CAN FD E2E or SecOC loss on `mcs_current_ceiling` / `hvil_ok` | `SWC-EN-MCS-SAFE` | Zero current request locally; HV-JB local fallback | `0x19`, `0x22` DID `F5A4` | ASIL-D *(illustrative)* / P0 |
| `DTC-EN-MCS-07` | Off-board 1000BASE-T link loss or EVCC session timeout | `SWC-EN-MCS-SESS` | Zero ceiling, request controlled session close | `0x19`, `0x22` DID `F5A5` | ASIL-B *(illustrative)* / P0 |
| `DTC-EN-MCS-08` | Unauthenticated V2GTP frame, Amd 1 MCS over TLS 1.2 or plaintext, rogue EVSE | `SWC-EN-MCS-SESS` | Drop frames, deny MCS service, log security event | `0x19`, `0x22` DID `F5A5` | SEC / P0 |
| `DTC-EN-MCS-09` | Coupler derate calibration, variant coding or RXSWIN CRC/version invalid | `SWC-EN-MCS-DIA` | Inhibit MCS contactor enable, fail-silent, config DTC | `0x19`, `0x2E`, `0x22` | SEC / ASIL-D *(illustrative)* / P0 |
| `DTC-EN-MCS-10` | Diagnostic authentication failure or `0x27` attempt to write safety calibration | `SWC-EN-MCS-DIA` | NRC `0x33`, security-event log, rate-limit timer | `0x29`, `0x27`, `0x19` | SEC / P0 |

**Diagnostic privilege rule (ISO 14229-1:2026):** `0x27` SecurityAccess is a legacy, rate-limited seed/key gate for non-safety diagnostic reads and must never be the sole authority for `0x2E` coupler derate writes, calibration changes or trust-store maintenance. Those operations require `0x29` Authentication (HSM-backed challenge-response) in an extended diagnostic session, recorded as a security-relevant event.

**Open calibration items:** (1) OEM HARA/TARA to confirm ASIL-D *(illustrative)* allocations, FTTI and DFA targets; (2) IEC TS 63379:2026 coupler/cable supplier thermal model, contact-tube temperature limits, coolant-flow thresholds and derate table *(assumption pending supplier data)*; (3) CharIN/NREL connector interoperability and UL 2251 / NRTL touch-safe certification mapping for target markets *(assumption)*; (4) ISO 15118-20/Amd 1:2026 MCS ServiceID, parameter set and TLS profile interoperability with production EVSE *(assumption)*; (5) E2E profile, DataIDs, SecOC freshness values and SOME/IP service IDs *(illustrative)*; (6) numeric DTC/DID/RID allocation and 12 V vs 24 V LV supply domain for HDV *(assumption)*; (7) V2X bidirectional MCS programme gate and grid-code authority owner.

---

## Reality Cross-Check

1. **Envelope distinction 1,250 V / 3,000 A vs 1,500 V / 3,000 A.** [CharIN MCS](https://www.charin.global/technology/mcs/) lists "max 1.250 volt & 3.000 ampere (DC)" as the MCS system recommendation, whereas [IEC TS 63379:2026](https://webstore.iec.ch/en/publication/67975) covers couplers and cable assemblies with rated operating voltage **not exceeding 1,500 V DC** and rated current **up to and including 3,000 A** (`accessed 2026-12-26`). The dossier does not treat these as interchangeable: the vehicle controller and thermal model shall be qualified to the certified coupler/cable rating, and the operational operating point is programme-gated. Calibration gap 2 in [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) remains **Open** pending supplier thermal data.
2. **IEC TS 63379 is a coupler/cable specification, not a vehicle ECU standard.** Its scope is vehicle connector, vehicle inlet and cable assembly with thermal sensing or thermal transport and thermal sensing (architecture 4.100). The allocation of proximity/lock/thermal channel supervision, derate calculation and hardwired disable to `ECU-EN-MCS` is a `DERIVED` engineering decomposition *(assumption)*, not a normatively mandated ECU split.
3. **Communication layering.** [CharIN MCS](https://www.charin.global/technology/mcs/) recommends "Ethernet + ISO/IEC 15118-20" and an on-handle software-interpreted override switch; [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html) adds the MCS service (`accessed 2026-12-26`). Because the prevailing D6 architecture places TLS 1.3 mTLS, EXI and PKI on `ECU-EN-ISO15118`, this dossier makes `ECU-EN-MCS` the inlet-local Ethernet termination and safety/derate authority rather than duplicating a second EVCC stack. Any production program that co-locates the EVCC stack with the inlet controller must re-run the G1/G3 placement gate and FFI analysis.
4. **Forward-looking maturity, not volume production.** `missing-ecu-discovery.md` §3 classifies `ECU-EN-MCS` as `Forward-looking`. [CharIN's official publication announcement for IEC TS 63379](https://www.charin.global/news/iec-ts-63379-for-megawatt-charging-system-mcs/) confirms standardization of the coupler/cable interface (`accessed 2026-12-26`), but no series-production MCS vehicle or >1 MW public charging interoperability matrix is claimed here. V2X bidirectional MCS is explicitly programme-gated (`VAR-HDV-MCS-002`).
5. **ISO 26262 and SOTIF scope.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) excludes electric shock, fire and energy-release hazards unless directly caused by malfunctioning E/E behaviour; `ECU-EN-MCS` safety requirements therefore address E/E-caused sustained HV closure, misleading current ceilings and masked thermal faults. [ISO 21448:2022](https://www.iso.org/standard/89949.html) SOTIF is not claimed for the coupler controller; if automated docking/alignment perception is introduced under `VAR-HDV-MCS-002`, a separate SOTIF trigger-condition analysis is required.
6. **Isolation and HV safety ownership.** D6 `REQ-EN-SAF-001` cites the class-B2 minimum (>= 100 Ohm/V DC, >= 500 Ohm/V AC, 500 Ohm/V combined AC/DC per [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) and [UN R100 (2024/1955)](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng), `accessed 2026-12-26`). On-board isolation resistance monitoring is assigned to the separate discovered `ECU-EN-IMD` ID; `SWC-EN-MCS-SAFE` consumes the validated result and never substitutes a coupler-side measurement for it.
7. **Diagnostic and update governance.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) separates `0x27` SecurityAccess from `0x29` Authentication; safety-calibration writes use `0x29` with HSM-backed challenge-response. UN R155 [2025/5] and UN R156 01 series (in force 2026-06-04) bind MCS firmware and derate-table updates to CSMS/SUMS and RXSWIN anti-downgrade, preventing OTA from relaxing the coupler thermal curve without re-certification.

---

## References

- IEC TS 63379:2026 — Vehicle connector, vehicle inlet and cable assembly for megawatt DC charging (<= 1,500 V DC, <= 3,000 A, thermal sensing / thermal transport and thermal sensing, architecture 4.100): https://webstore.iec.ch/en/publication/67975 (accessed 2026-12-26)
- CharIN, Megawatt Charging System (MCS) — Class 6-8 requirements, 1,250 V / 3,000 A DC, Ethernet + ISO/IEC 15118-20, UL 2251 touch-safe, software-interpreted override switch, V2X: https://www.charin.global/technology/mcs/ (accessed 2026-12-26)
- CharIN, Official publication of IEC TS 63379 for Megawatt Charging System (MCS) standardization: https://www.charin.global/news/iec-ts-63379-for-megawatt-charging-system-mcs/ (accessed 2026-12-26)
- CharIN, White Paper Megawatt Charging System (MCS) v2.0 (2025-05-08): https://www.charin.global/media/pages/technology/knowledge-base/0c2cc2c8da-1747654352/250508_whitepaper_megawatt_charging_system_2.0.pdf (accessed 2026-12-26)
- CharIN / NREL, MCS Connector Testing Report (fit, ergonomics, thermal performance): https://www.charin.global/media/pages/technology/mcs/08a5ac738d-1716382209/mcs-event-4-report-public-release.pdf (accessed 2026-12-26)
- ISO 15118-20:2022 — Road vehicles — Vehicle-to-grid communication interface — Part 20: https://www.iso.org/standard/77845.html (accessed 2026-12-26)
- ISO 15118-20:2022/Amd 1:2026 — AC DER service, MCS service, improved security concept: https://www.iso.org/standard/87920.html (accessed 2026-12-26)
- IEC 61851-1:2017 — Electric vehicle conductive charging system — Part 1: General requirements: https://webstore.iec.ch/en/publication/33644 (accessed 2026-12-26)
- IEC 62196-1 ed. 5.0 preview — Plugs, socket-outlets, vehicle connectors and vehicle inlets: https://webstore.ansi.org/preview-pages/IEC/preview_iec62196-1%7Bed5.0%7Den.pdf (accessed 2026-12-26)
- ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety: https://www.iso.org/standard/81746.html (accessed 2026-12-26)
- UN Regulation No. 100 (2024/1955) — Electric powertrain vehicle safety, on-board isolation resistance monitoring: https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng (accessed 2026-12-26)
- ISO 26262-3:2018 — Concept phase (HARA, Safety Goals, scope exclusions): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (Clause 5.4.9 / Table 1): https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO 21448:2022 — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/89949.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer (`0x27` vs `0x29`): https://www.iso.org/standard/87962.html (accessed 2026-12-26)
- ISO 13400 — Diagnostic communication over Internet Protocol (DoIP): https://www.iso.org/standard/86186.html (accessed 2026-12-26)
- ISO 16750-2:2023 and ISO 16750-4:2023 — Road vehicles — Environmental conditions and tests for electrical/electronic equipment: https://www.iso.org/standard/76119.html ; https://www.iso.org/standard/77580.html (accessed 2026-12-26)
- UN Regulation No. 155 [2025/5], Cybersecurity Management System: https://unece.org/vehicles-standards/un-regulation-no-155-cybersecurity-and-cybersecurity-management-system (accessed 2026-12-26)
- UN Regulation No. 156, 01 series (in force 2026-06-04), Software Updates Management System and RXSWIN: https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system (accessed 2026-12-26)
- UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583), EMC: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of Diagnostic Event Manager (Dem): https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)
- [Missing ECU discovery audit](../audits/missing-ecu-discovery.md) §2-§3 and calibration item 2; [D6 domain V-Model](../domains/06-energy-charging-thermal.md); [D6 web evidence](../web-evidence/06-energy-charging-thermal.md); [ISO 15118 EVCC dossier](./ecu-en-iso15118.md); [CCM dossier](./ecu-en-ccm.md) (accessed 2026-12-26)

