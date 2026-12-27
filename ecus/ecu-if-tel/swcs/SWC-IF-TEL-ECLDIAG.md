# SWC-IF-TEL-ECLDIAG

**Parent ECU:** `ECU-IF-TEL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-tel.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-tel.md).

### 5.3 `SWC-IF-TEL-ECLDIAG` — eCall / ERA-GLONASS & Diagnostics

**Responsibility:** SRS/manual SOS trigger supervision, UN R144 Annex 12 Table 11 MSD assembly (10 elements), GNSS position/trust supervision and last-known-position fallback, regional eCall/ERA-GLONASS variant routing *(assumption)*, backup-power duty supervision, UDS/DoIP/SOVD diagnostic server, Dem DFC management and OTA/UCM coordination for the telematics SoftwareCluster. Traces `FR-TEL-003`, `SAF-TEL-001`..`SAF-TEL-004`, `ENV-TEL-002`, `DIAG-TEL-001`..`DIAG-TEL-004`, `VAR-TEL-004`, `SEC-TEL-004`, `SEC-TEL-005`.

#### 5.3.1 Block architecture (Diagram 11 — `flowchart`)

```mermaid
flowchart TD
  SRS["E2E protected srs_crash from ECU-CH-SRS"] --> TRIG["Emergency trigger supervisor"]
  SOS["Manual SOS switch"] --> TRIG
  E2E["CRC rolling counter deadline checker"] --> TRIG
  PWR["power_mode shed_level and backup supply"] --> BUP["Backup power and shed monitor"]
  GNSS["GNSS pos time and quality"] --> POS["Position and trust estimator"]
  LAST["Last known position store"] --> POS
  VIN["VIN vehicle type propulsion storage"] --> MSD["MSD builder 10 Annex 12 fields"]
  TRIG --> MSD
  POS --> MSD
  BUP --> MSD
  MSD --> CALL["IMS eCall and MSD transmitter"]
  CALL --> HMI["Visual fault indication via ECU-IF-IC"]
  CALL --> DEM["Dem and DFC manager"]
  DM["UDS DoIP SOVD diagnostic server"] --> SEC["0x29 auth and session gate"]
  SEC --> DM
  DM --> DTC["DTC snapshot and DID RID store"]
  DM --> RID["0x31 eCall self-test and RF loopback"]
  UCM["A/B UCM and RXSWIN supervisor"] --> DM
  DEM --> DTC
```

#### 5.3.2 Decision flowchart — emergency trigger and MSD trust decision (Diagram 12 — `flowchart`)

Traces `UC-TEL-003`, `FR-TEL-003`, `SAF-TEL-002`, `PERF-TEL-003`; implements UN R144 Annex 12 Table 11 MSD field set [R4].

```mermaid
flowchart TD
  START["Emergency event or periodic self-check"] --> E2E["Verify CRC counter and deadline"]
  E2E -- "Invalid" --> DEM["Latch Dem DFC and hold last valid emergency state"]
  E2E -- "Valid" --> SRC["Automatic SRS or manual SOS"]
  SRC --> BUP["Backup supply and shed level sufficient"]
  BUP -- "No" --> FAULT["Visual fault indication and retry on restored supply"]
  BUP -- "Yes" --> GNSS["GNSS fix fresh and quality trusted"]
  GNSS -- "Yes" --> GOOD["Position can be trusted = true and use current lat lon dir"]
  GNSS -- "No" --> LAST["Use last known position and set trust = false"]
  GOOD --> MSD["Build 10 MSD fields per UN R144 Annex 12 Table 11"]
  LAST --> MSD
  MSD --> IMS["Request IMS emergency bearer via SWC-IF-TEL-MODEM"]
  IMS --> PSAP["Transmit MSD and open bidirectional voice"]
  PSAP --> ACK["PSAP acknowledgement"]
  ACK -- "Timeout" --> RETRY["Bounded retry and visual fault if exhausted"]
  ACK -- "Confirmed" --> END["Hold call until hang-up or power loss"]
  RETRY --> END
  FAULT --> END
  DEM --> END
```

#### 5.3.3 Interaction sequence — crash eCall, backup power and diagnostics (Diagram 13 — `sequenceDiagram`)

Traces `UC-TEL-003`, `UC-TEL-008`, `SAF-TEL-003`, `DIAG-TEL-001`, and UN R144 backup-power duty [R4].

```mermaid
sequenceDiagram
  participant SRS as "ECU-CH-SRS"
  participant ECL as "SWC-IF-TEL-ECLDIAG"
  participant MOD as "SWC-IF-TEL-MODEM"
  participant PWR as "ECU-EN-PWR and backup supply"
  participant PSAP as "PSAP over IMS"
  participant DEM as "ECU-SY-DEM and UDS server"
  participant TST as "ECU-NW-DIAG tester"
  SRS->>ECL: "E2E protected srs_crash"
  ECL->>ECL: "Verify CRC counter and deadline"
  ECL->>PWR: "Request emergency supply retention"
  PWR-->>ECL: "Backup supply active and shed held"
  ECL->>ECL: "Build MSD with 10 Annex 12 fields"
  ECL->>MOD: "Request IMS emergency bearer"
  MOD-->>ECL: "Emergency radio ready"
  ECL->>PSAP: "Transmit MSD and establish voice"
  PSAP-->>ECL: "MSD acknowledgement and audio channel"
  Note over ECL,PWR: "UN R144 backup duty: 5 min voice, 60 min call-back idle, 5 min voice"
  ECL->>DEM: "Report eCall event and gPTP-stamped snapshot"
  TST->>DEM: "UDS over DoIP 0x22 DID and 0x19 DTC after 0x29 auth"
  DEM-->>TST: "DTC snapshot RXSWIN and eCall state"
  Note over ECL,DEM: "0x31 eCall self-test and 0x85 are blocked while emergency call is active"
```

#### 5.3.4 State machine — eCall and diagnostic states (Diagram 14 — `stateDiagram-v2`)

Traces `SWE3-TEL-001`, `FR-TEL-003`, `DIAG-TEL-004`.

```mermaid
stateDiagram-v2
  state "Ecall_Idle" as E0
  state "Preempt_Check" as E1
  state "MSD_Build" as E2
  state "Call_Setup" as E3
  state "Voice_Active" as E4
  state "Call_Back_Idle" as E5
  state "Ecall_Fault" as E6
  state "Self_Test_Running" as E7
  [*] --> E0: "Backup supply charged"
  E0 --> E1: "SRS or SOS with valid E2E"
  E0 --> E7: "0x31 routine in safe stationary state"
  E7 --> E0: "Routine complete or aborted"
  E1 --> E2: "Power and radio path available"
  E1 --> E6: "E2E invalid or supply depleted"
  E2 --> E3: "10 MSD fields encoded"
  E3 --> E4: "PSAP MSD ack and voice up"
  E3 --> E6: "Attach or MSD retry exhausted"
  E4 --> E5: "Voice ended but callback window open"
  E5 --> E4: "PSAP callback voice"
  E4 --> E0: "Call released and main power restored"
  E5 --> E0: "Callback window expired"
  E6 --> E0: "Fault cleared after restored supply and self-test"
```

#### 5.3.5 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Inputs | E2E `srs_crash`, manual `sos_trig`, `power_mode`, `shed_level`, backup-supply voltage/state, GNSS lat/lon/direction/time/quality, last-known position store, VIN / vehicle type / propulsion storage type *(illustrative DID set)*, `ims_emergency_active`, UDS request from `ECU-SY-DEM` | [R4] Annex 12 Table 11 + [R6] |
| Outputs | `msd_payload` (10 fields), `ecall_state`, `position_can_be_trusted`, visual fault indication request to `ECU-IF-IC`, Dem DFC/DTC and gPTP-stamped snapshots, RXSWIN readback, `0x31` routine result | [R4][R6][R8] |
| Scheduling | 10 ms E2E trigger supervision *(illustrative)*; event-triggered MSD build with bounded < 50 ms WCET *(illustrative)*; UDS diagnostic server on AP diagnostic partition *(assumption)*; backup-supply monitor 100 ms cyclic *(illustrative)*; eCall tasks pinned to highest ASIL-B *(illustrative)* priority | *(illustrative / assumption)* |
| Calibration | MSD retry count and inter-retry timer *(illustrative 3 attempts / 2 s)*, GNSS freshness threshold *(illustrative 5 s)*, position-trust confidence threshold *(assumption)*, backup-power duty 5 + 60 + 5 min [R4], DTC ageing threshold *(illustrative 40 ignition cycles)*, `0x29` seed/key algorithm and session timeout *(assumption)* | [R4] + *(illustrative / assumption)* |
| Failure modes / DTC | No network / attach failure `U2103` *(illustrative)*; lost `srs_crash` E2E `U0100` *(illustrative)*; internal fault `B1342` *(illustrative)*; GNSS antenna fault `B22A1` *(illustrative)*; backup supply depleted or impact-damaged `B1291` *(illustrative)*; control module internal `U3000` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative assignments)* |
| UDS handling | `0x10` DiagnosticSessionControl, `0x11` ECUReset, `0x14` ClearDiagnosticInformation (safety events protected), `0x19` ReadDTCInformation + snapshot, `0x22` DID incl. `F190` VIN / `F195` SW version / RXSWIN *(illustrative)*, `0x27`/`0x29` authentication, `0x2E` coding, `0x31` eCall self-test, `0x85` never suppresses ASIL-B/UN R144 events; DoIP ISO 13400-2 and SOVD transport | [R3][R6][R8] + D5 `DIAG-IF-001`-`DIAG-IF-004` |

### 5.4 Shared diagnostic and DTC/UDS matrix

| Service / DTC | Pairing SWC | Gate / interlock | Source / marker |
|---|---|---|---|
| `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85`, `0x86` ResponseOnEvent | `SWC-IF-TEL-ECLDIAG` (server) with `MODEM` / `V2XSEC` data providers | `0x29` before `0x2E` and forensic log; `0x31` aborts during eCall *(assumption)*; `0x85` never masks safety events | [R3][R6] |
| `U0100` Lost communication with `ECU-CH-SRS` / `ECU-EN-PWR` | `SWC-IF-TEL-ECLDIAG` / `MODEM` | E2E deadline timeout; snapshot `power_mode` | *(illustrative OEM assignment)* |
| `U2103` Cellular attach / back-end session unavailable | `SWC-IF-TEL-MODEM` / `V2XSEC` | Retry counter exhausted | *(illustrative OEM assignment)* |
| `B1291` eCall backup-supply or antenna fault | `SWC-IF-TEL-ECLDIAG` | UN R144 HMI fault indication [R4] | *(illustrative OEM assignment)* |
| `B1342` ECU internal / HSM fault | All three SWCs | Dem immediate latch and safe state | *(illustrative OEM assignment)* |
| `B22A1` UICC, GNSS or credential invalid | `MODEM` / `ECLDIAG` / `V2XSEC` | Security-event log where credential-related | *(illustrative OEM assignment)* |
| `U3000` Control module internal / policy violation | `V2XSEC` / `MODEM` | Security-event log to `ECU-SY-SOC` | *(illustrative OEM assignment)* |

---

## 6. Open calibration ledger

1. OEM HARA/TARA sign-off on ASIL-B relay supervision versus QM hotspot/media split, measured FTTI and eCall trigger latency *(illustrative today)*.
2. HSM key-handle lifecycle and PC5 security policy per PSID/ITS-AID and Geographical Area, including `REQUIRED` coverage for safety-relevant services [R1][R2].
3. Post-impact component boundary and backup-power chemistry/sizing against UN R144 para 7.6.1 / 35.9.1 duty profile [R4].
4. Regional eCall/ERA-GLONASS variant routing and separate regional type-approval evidence (UN R144 does not cover all regional emergency-call systems) [R4].
5. RF coexistence and EMC margin between 5G NR TX, PC5 sidelink, Wi-Fi hotspot and GNSS receive under UN R10 and ISO 16750 / LV 124 transients.
6. Thermal derate curve, antenna-mux insertion loss and LV power-shed order with `ECU-EN-PWR` and `ECU-IF-ECL` [R4].
7. Diagnostic DID/RID numeric allocation, DTC OEM encoding and `0x29` seed/key algorithm with `ECU-SY-DEM` and `ECU-SY-SEC` [R6].
8. Back-end PKI pin rotation, certificate revocation cadence and security-event retention for continual CSMS monitoring [R3][R5].
9. OTA A/B slot partition size, RXSWIN reporting and rollback proof for modem firmware and telematics SWCs [R7][R8].
10. `v2x_link_quality` / `cam_relay` interface calibration with `ECU-AD-V2X` preserving the D5 no-origination boundary [R1].

---

## Reality Cross-Check

| Claim | Primary-source basis | Limitation / reality gap |
|---|---|---|
| 5G System V2X supports PC5 (LTE/NR) and Uu (E-UTRA/NR) independently for transmission and reception; IMS emergency sessions are prioritised over PC5 V2X; radio-resource authorisation depends on serving-cell SIB or ME/UICC provisioning | [R1] (accessed 2026-12-26) | The dossier's 3 s attach, 50 ms trigger and 10 s MSD budgets are *(illustrative / assumption)*; 3GPP TS 23.287 specifies architecture and authorisation rules, not vehicle-level eCall timing |
| NR PC5 unicast security uses long-term credentials -> 256-bit `KNRP` -> 256-bit `KNRP-sess` -> `NRPIK`/`NRPEK`, with `REQUIRED` / `PREFERRED` / `NOT NEEDED` policies and mandatory NIA0/128-NIA1/128-NIA2 plus NEA0/128-NEA1/128-NEA2 support | [R2] (accessed 2026-12-26) | Exact HSM API, key-handle representation and credential provisioning backend are OEM/Tier-1 specific *(assumption)*; broadcast/groupcast security is provided at the V2X application layer outside 3GPP TS 33.536 |
| UN R144 specifies 10 MSD elements in Annex 12 Table 11, post-impact operational verification (para 7.7 / 35.10), and a backup-power duty of 5 min voice + 60 min call-back idle + 5 min voice (para 7.6.1 / 26.7 / 35.9.1) | [R4] (accessed 2026-12-26) | UN R144 clause 1.2 excludes communication-module/antenna functionality unless expressly prescribed and excludes additional data beyond the MSD; ERA-GLONASS is a separate regional regime and is not certified by UN R144 |
| UN R155 [2025/5] requires CSMS covering development, production and post-production, continual monitoring with forensic data capability, and Annex 5 Part A 4.3.1 back-end threats with Part C M1-M5 mitigations | [R3] (accessed 2026-12-26) | Concrete TARA ratings, pinning policy and SIEM/VSOC integration are not dictated by the regulation and remain to be calibrated |
| ISO/SAE 21434:2021 provides technology-agnostic cybersecurity engineering requirements with Clause 15 TARA methods | [R5] (accessed 2026-12-26) | The standard does not prescribe TLS 1.3, MACsec or HSM implementation choices; those are architectural selections *(assumption)* aligned with the repository baseline |
| AUTOSAR AP R24-11 UDS/DoIP/SOVD diagnostic servers and UCM authenticated A/B update + rollback match the diagnostic/update tier allocated to `HPC-CENTRAL` | [R6][R7] and UN R156 [R8] (accessed 2026-12-26) | The exact SoftwareCluster diagnostic addressing, DID `F190`/`F195` and DTC numeric codes are *(illustrative OEM assignments)*, not standard-mandated values |
| `G2 + G3 + G4` shared placement and three-SWC refinement are consistent with the canonical catalogue and D5 domain derivation | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D5 domain specification](../domains/05-infotainment-connectivity-hmi.md) (2026-12-26) | Physical partition between `ZCU-FL` and `HPC-CENTRAL`, ASIL-B allocation and CPU/RAM budgets are *(illustrative / assumption)* pending OEM HARA, TARA and timing measurement |

---

## References

1. `[R1]` ETSI TS 123 287 V19.1.0 (3GPP TS 23.287 Release 19) — 5G; Architecture enhancements for 5G System (5GS) to support Vehicle-to-Everything (V2X) services (PC5 LTE/NR, Uu, IMS emergency priority, radio-resource authorisation) — https://www.etsi.org/deliver/etsi_ts/123200_123299/123287/19.01.00_60/ts_123287v190100p.pdf — accessed 2026-12-26.
2. `[R2]` ETSI TS 133 536 V19.0.0 (3GPP TS 33.536 Release 19) — LTE; 5G; Security aspects of 3GPP support for advanced Vehicle-to-Everything (V2X) services (PC5 unicast key hierarchy, NIA/NEA algorithms, security policies) — https://www.etsi.org/deliver/etsi_ts/133500_133599/133536/19.00.00_60/ts_133536v190000p.pdf — accessed 2026-12-26.
3. `[R3]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system (CSMS, continual monitoring, forensic data, Annex 5 back-end threats 4.3.1 and mitigations M1-M5) — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng — accessed 2026-12-26.
4. `[R4]` UN Regulation No. 144 — Accident Emergency Call Systems (AECC/AECD/AECS, para 7.6.1 / 26.7 / 35.9.1 backup-power duty, para 7.7 / 35.10 impact resistance, Annex 12 Table 11 MSD) — https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2018/R144e.pdf — accessed 2026-12-26.
5. `[R5]` ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering (Clause 15 threat analysis and risk assessment) — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
6. `[R6]` AUTOSAR Adaptive Platform R24-11 — Specification of Diagnostics (UDS ISO 14229-1, DoIP ISO 13400-2, SOVD, SoftwareCluster diagnostic servers, authorization) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26.
7. `[R7]` AUTOSAR Adaptive Platform R24-11 — Specification of Update and Configuration Management (authenticated A/B update, version reporting, validation, rollback) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
8. `[R8]` UN Regulation No. 156 — Software update and software update management system (RXSWIN, integrity protection, rollback/safe state) — https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-156.en.pdf — accessed 2026-12-26.
