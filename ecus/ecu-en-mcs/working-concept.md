# ECU-EN-MCS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-mcs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-mcs.md).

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
