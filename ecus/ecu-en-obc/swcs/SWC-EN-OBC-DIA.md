# SWC-EN-OBC-DIA

**Parent ECU:** `ECU-EN-OBC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-obc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-obc.md).

### 5.5 SWC-4: `SWC-EN-OBC-DIA` — Diagnostics, Variant Coding & SecOC Supervisor

**Responsibility:** Dem/Dcm event handling, UDS `0x19`/`0x22`/`0x29`/`0x31` services over DoIP, authenticated variant-coding storage, SecOC freshness/key-handling boundary with `ECU-SY-HSM`, OTA A/B slot staging coordination and safe-state boot confirmation. Implements `REQ-OBC-DIA-001..003`, `REQ-OBC-SEC-003`, `REQ-OBC-CFG-003`.

**Diagram 19 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    TEST["DoIP Tester And ECU-SY-BOOT"] --> DCM["Dcm UDS Dispatcher"]
    subgraph SWC["SWC-EN-OBC-DIA"]
        SEC["UDS 0x29 SecurityAccess"]
        DID["DID Data Provider"]
        RID["0x31 Routine Control"]
        DEMMGR["Dem Event Manager"]
        CFG["Authenticated Variant Coding"]
        SECINC["SecOC Freshness Supervisor"]
        OTA["OTA Slot And Boot Confirm"]
    end
    DCM --> SEC
    DCM --> DID
    DCM --> RID
    SEC --> HSM["ECU-SY-HSM Challenge Response"]
    DID --> CFG
    RID --> SAFE["SWC-EN-OBC-SAFE"]
    DEMMGR --> DCM
    CFG --> SAFE
    SECINC --> PFC["SWC-EN-OBC-PFC"]
    OTA --> SAFE
```

**Diagram 20 — Decision flowchart** (SWE.3):

```mermaid
flowchart TD
    A["UDS Request Received Over DoIP"] --> B{"Service allowed in current session?"}
    B -->|"no"| X["NRC 0x22 Conditions Not Correct"]
    B -->|"yes"| C{"0x29 SecurityAccess passed with HSM?"}
    C -->|"no"| Y["NRC 0x33 Security Access Denied"]
    C -->|"yes"| D{"HV contactors open and current zero?"}
    D -->|"no"| Z["Block actuator routine and report condition"]
    D -->|"yes"| E{"Service is 0x19 or 0x22 or 0x31?"}
    E -->|"0x19"| F["Return DTC freeze frame and fault counters"]
    E -->|"0x22"| G["Return DID snapshot with no secrets"]
    E -->|"0x31"| H["Run bounded self test in SAFE and return result"]
    F --> DEM["Dem Read"]
    G --> DEM
    H --> DEM
```

**Diagram 21 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant TST as "DoIP Tester"
    participant DCM as "SWC-EN-OBC-DIA Dcm"
    participant HSM as "ECU-SY-HSM"
    participant SAFE as "SWC-EN-OBC-SAFE"
    participant DEM as "Dem"
    TST->>DCM: "0x29 requestSeed"
    DCM->>HSM: "Challenge generation"
    HSM-->>DCM: "Seed and key verification handle"
    TST->>DCM: "0x29 sendKey"
    DCM->>HSM: "Verify challenge response"
    HSM-->>DCM: "Authenticated"
    TST->>DCM: "0x19 ReadDTCInformation"
    DCM->>DEM: "Read isolation or thermal DTC and freeze frame"
    DEM-->>DCM: "DTC status and snapshot"
    DCM-->>TST: "DTC response without certificate secrets"
    TST->>DCM: "0x31 RoutineControl gate driver test"
    DCM->>SAFE: "Check contactors open and current zero"
    SAFE-->>DCM: "Preconditions OK and test result"
    DCM-->>TST: "Routine result"
```

**Diagram 22 — Diagnostic state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "DEFAULT SESSION" as DEF
    state "EXTENDED SESSION" as EXT
    state "SECURITY_UNLOCKED" as SEC
    state "ROUTINE_ACTIVE" as RID
    state "OTA_STAGING" as OTA
    state "FAIL_SAFE_DIAG" as ERR
    [*] --> DEF
    DEF --> EXT : "0x10 diagnostic session control"
    EXT --> SEC : "0x29 seed key verified by HSM"
    SEC --> RID : "0x31 with HV contactors open"
    RID --> SEC : "Bounded self test complete"
    SEC --> OTA : "Authenticated A/B slot switch and boot confirm"
    OTA --> DEF : "Rollback or verified boot and power stage release"
    EXT --> ERR : "Invalid config CRC or unsigned image"
    ERR --> DEF : "Restore prior verified slot and latch U2101 illustrative"
```

| Port direction | Signal / service | Unit / encoding | Protection | Source / sink |
|---|---|---|---|---|
| Input | UDS `0x10`, `0x14`, `0x19`, `0x22`, `0x29`, `0x31`, `0x2E`, `0x3E` | ISO 14229-1 messages over ISO 13400 DoIP | `0x29` HSM-backed challenge-response | Workshop tester / `ECU-SY-BOOT` |
| Input | `safe_fault_code`, `freeze_frame`, `evcc_session_event`, `secoc_freshness` | uint16 / struct / enum / counter | Dem latched storage | `SWC-EN-OBC-SAFE`, `SWC-EN-OBC-EVCC`, `SWC-EN-OBC-PFC` |
| Output | `variant_code`, `config_crc`, `config_version`, `boot_confirm` | enum / uint32 / uint32 / bool | Authenticated config item + monotonic version | `SWC-EN-OBC-SAFE`, `ECU-SY-BOOT` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `DemEventHandler` | Event-driven, priority P3 | <= 200 us *(illustrative)* | Static event buffer, no dynamic allocation |
| `DcmServiceRunnable` | 10 ms *(illustrative)*, priority P3 | <= 1 ms *(illustrative)* | Actuator routines gated on contactors open and current zero |
| `SecocFreshnessRunnable` | 10 ms *(illustrative)*, priority P2 | <= 150 us *(illustrative)* | Freshness counter persisted safely |

| Calibration item | Value | Status |
|---|---|---|
| `C_CFG_AUTH_CRC` / `C_CFG_MONOTONIC_VERSION` | Authenticated config item per `REQ-EN-CFG-004` | Sourced from D6 standard |
| `C_DIAG_SESSION_TIMEOUT_MS` | 5000 *(illustrative)* | OEM diagnostic policy |
| `C_OTA_PRECOND_SOC_PCT` / `C_OTA_PRECOND_LV_V` | >= 30 % / >= 12.4 V *(illustrative)* | `REQ-EN-SEC-004` |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Invalid or downgraded calibration | CRC / monotonic version check | Inhibit HV enable, default safe cooling | `U4011` Variant coding invalid *(illustrative)*; `0x2E` authenticated rewrite *(illustrative)* |
| OTA image / boot signature failure | HSM signature check + boot counter | Rollback previous verified slot, hold power stage disabled | `U2101` Boot verification failed *(illustrative)* (`REQ-EN-SEC-004`) |
| SecOC freshness or replay fault | Counter / MAC verification | Discard command, request safe state on repeated loss | `U4012` SecOC authentication failure *(illustrative)*; `0x19` security event |
| UDS routine requested while HV live | Contactor + current-zero precondition | NRC `0x22`, no routine execution | No DTC; diagnostic log entry |

---

## 6. Consolidated DTC / UDS and DID / RID Ledger

All hex codes below are *(illustrative)* ECU-specific allocations unless the UDS service number is cited from ISO 14229-1; service numbers `0x10`, `0x14`, `0x19`, `0x22`, `0x29`, `0x2E`, `0x31`, `0x3E` follow the D6 diagnostic baseline (`REQ-EN-DIA-001..003`).

| DTC *(illustrative)* | Owner SWC | Condition | Status / safe reaction | UDS service / DID or RID *(illustrative)* |
|---|---|---|---|---|
| `U1011` | `EVCC` | EXI decode error | Session inhibited | `0x19`, DID `0xF1A1` |
| `U1012` | `EVCC` | TLS 1.2 downgrade attempt on ISO 15118-20 | Session rejected, security event | `0x19` |
| `U1013` | `EVCC` | Signed limit conflicts with CP/BMS envelope | Clamp to minimum envelope | `0x19`, `0x22` |
| `U1014` | `EVCC` | EVCC session timeout | Authorisation false | `0x19` |
| `U2011` | `PFC` | AC current plausibility | Ramp to zero | `0x19`, DID `0xF1A2` |
| `U2012` | `PFC` | HV DC-link overvoltage | Comparator + software inhibit | `0x19` with freeze frame |
| `U2013` | `PFC` | Gate-driver overcurrent trip | Latch-off until service reset | `0x31` gate-driver self-test |
| `U2014` | `PFC` | Grid phase-lock / islanding loss | Reverse transfer inhibited | `0x19` |
| `U3011` | `SAFE` | Isolation below UN R100 limit | Hard-wired shutdown < 20 ms *(illustrative)* | `0x19`, DID `0xF1A3` |
| `U3012` | `SAFE` | Ground-fault / residual-current trip | Hardware inhibit | `0x19` with freeze frame |
| `U3013` | `SAFE` | HVIL open during charge | Power stage disabled, contactor open request | `0x19` |
| `U3014` | `SAFE` | Dual-inverted enable mismatch | Permanent inhibit until reset | `0x31` inhibit self-test |
| `U3015` | `SAFE` | OBC overtemperature cut-off | Latch-off + D6 thermal derate | `0x19` |
| `U4011` | `DIA` | Variant coding CRC / version invalid | HV enable inhibited | `0x2E`, `0x22` |
| `U4012` | `DIA` | SecOC freshness / replay fault | Discard command, safe state on repeated loss | `0x19` |
| `U2101` | `DIA` | OTA boot verification failure | Rollback previous verified slot | `0x19` (`REQ-EN-SEC-004`) |

---

## Reality Cross-Check

| Claim in this dossier | Primary-source reality | Implication / gap |
|---|---|---|
| ISO 26262 ASIL-D safety allocation for HV OBC behaviour | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) explicitly excludes electric shock, fire, smoke, heat, radiation, toxicity, flammability, reactivity, corrosion and energy release **unless directly caused by malfunctioning behaviour of safety-related E/E systems** (accessed 2026-12-26). | The `ASIL-D (HV safety)` catalogue shorthand must be decomposed: ISO 26262 covers E/E malfunction (e.g. spurious gate enable, frozen protection loop), while direct-contact/shock and isolation resistance are verified against UN R100 and IEC 61851-1. Vehicle-specific HARA remains open (`HAZ-EN-001` calibration). |
| Isolation and shock thresholds | [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) para 5.1.3.1 requires >= 500 ohm/V for AC HV buses and >= 100 ohm/V for DC HV buses when AC/DC buses are galvanically separated; paras 5.1.1.1/5.1.1.2 require IPXXD/IPXXB; para 5.1.1.1 exception requires <= 60 V DC or <= 30 V AC rms within 1 s after connector separation (accessed 2026-12-26). | `C_ISO_LIMIT_AC_OHM_PER_V` and `C_ISO_LIMIT_DC_OHM_PER_V` are sourced regulatory floors; OEM trip margin, measurement injection method per Annex 5A and FTTI < 20 ms *(illustrative)* still need calibration. |
| CP duty cycle and current limit derivation | [IEC 61851-1:2017](https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf) Annex A Tables A.7/A.8 define 10 %..85 % -> `D x 0.6 A`, 85 %..96 % -> `(D - 64) x 2.5 A`, 96 %..97 % -> 80 A, 0 A outside valid band, 5 % -> digital communication required, and frequency window (1 ± 5) kHz (accessed 2026-12-26). | `SWC-EN-OBC-SAFE` and `SWC-EN-OBC-PFC` both consume CP limits; the D6 baseline places CP/PP sensing on `ECU-EN-CCM` (G2), so the OBC must treat `cp_duty` as an E2E-protected remote signal plus a local pilot plausibility check, not as an independent analogue source. |
| AC inlet ratings | [IEC 62196-2:2025](https://cdn.standards.iteh.ai/samples/iec/iec-62196-2-2025/3f1fcf4c55d9418dbaa885c311bb446d/iec-62196-2-2025.pdf) covers <= 480 V AC, <= 63 A three-phase or <= 70 A single-phase, -30 °C to +40 °C, with CP on contact 6 and PP/CS on contact 7 for types 2/3/4 (accessed 2026-12-26); [IEC 61851-1:2017](https://webstore.iec.ch/en/publication/33644) applies to EVSE up to 1000 V AC / 1500 V DC (accessed 2026-12-26). | The D6 baseline 3.7–11 kW OBC envelope *(illustrative)* is consistent with these coupler ratings; a higher-power OBC class would require a different coupler/standard boundary and is out of scope here. |
| ISO 15118-20 security and bidirectional services | [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) and its [public copy](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) require mutual TLS 1.3 `[V2G20-1264]`, EVCC as TLS client `[V2G20-2362]`, no application data before handshake `[V2G20-2363]`, EXI 1.0 schemas, and ServiceIDs 1 (`AC`), 5 (`AC_BPT`), 6 (`DC_BPT`); TLS 1.2 is permitted only for ISO 15118-2 backwards compatibility `[V2G20-2359]` (accessed 2026-12-26). | Mixed TLS 1.3 / ISO 15118-2 interoperability failures are a known field class; `REQ-OBC-SEC-001` therefore forbids offering ISO 15118-20 over TLS 1.2. ISO 15118-20/Amd 1:2026 adds AC DER and MCS services ([ISO 15118-20/Amd 1](https://www.iso.org/standard/87920.html), accessed 2026-12-26) — future AC DER calibration ledger item. |
| G3/G1 protocol split | D6 baseline allocates the ISO 15118 application layer to `ECU-EN-ISO15118` on `HPC-CENTRAL` (G3) and the converter loop to `ECU-EN-OBC` on `EDGE-LOCAL` (G1) ([D6 architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md)). | This dossier models `SWC-EN-OBC-EVCC` as the G1-side *contract/session adapter*, not a full TLS/IP stack, preserving G1 determinism and freedom from interference; exact RTE/signal-to-service boundary and HSM key-handling latency are *(assumption)* pending integration. |

**Open calibration ledger:** (1) Vehicle HARA and FTTI for OBC isolation/ground-fault/HVIL trips; (2) OEM isolation trip margin above UN R100 floors and ground-fault threshold; (3) PFC current-loop bandwidth, slew rate and IEC 61851-1 Table A.6 response compliance; (4) derate/cut-off curve versus coolant flow and `ECU-EN-COOLP` plausibility; (5) OBC power class and `AC_BPT` / AC DER enablement per `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`; (6) concrete DTC/DID/RID allocation to OEM diagnostic specification.

---

## References

- ISO 15118-20:2022 — Road vehicles — Vehicle to grid communication interface — Part 20: 2nd generation network layer and application layer requirements: https://www.iso.org/standard/77845.html (accessed 2026-12-26)
- ISO 15118-20:2022 public copy (copied with permission of ANSI on behalf of ISO for the USDOT NEVI programme) — `[V2G20-1264]`, `[V2G20-2359]`, `[V2G20-2362]`, `[V2G20-2363]`, Table 5, Table 204 ServiceIDs, EXI 1.0 schema namespaces: https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf (accessed 2026-12-26)
- ISO 15118-20:2022/Amd 1:2026 — AC DER service, MCS service, and improved security concept: https://www.iso.org/standard/87920.html (accessed 2026-12-26)
- IEC 61851-1:2017 — Electric vehicle conductive charging system — Part 1: General requirements, Annex A (normative, control pilot PWM) and Annex B (normative, proximity detection): https://webstore.iec.ch/en/publication/33644 and preview https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf (accessed 2026-12-26)
- IEC 62196-2:2025 — Plugs, socket-outlets, vehicle connectors and vehicle inlets — Part 2: Dimensional compatibility requirements for AC pin and contact-tube accessories: https://cdn.standards.iteh.ai/samples/iec/iec-62196-2-2025/3f1fcf4c55d9418dbaa885c311bb446d/iec-62196-2-2025.pdf (accessed 2026-12-26)
- IEC 62196-3:2022 — Dimensional compatibility requirements for DC and AC/DC pin and contact-tube vehicle couplers: https://standards.iteh.ai/catalog/standards/iec/86e054c8-de5a-4cb4-a814-907ad14f18cb/iec-62196-3-2022 (accessed 2026-12-26)
- UN Regulation No. 100, Revision 3 — Uniform provisions concerning the approval of vehicles with regard to specific requirements for the electric power train, paras 5.1.1–5.1.3 and Annex 5A: https://unece.org/sites/default/files/2024-01/R0100r3e.pdf (accessed 2026-12-26)
- ISO 26262-3:2018 — Road vehicles — Functional safety — Part 3: Concept phase (HARA, Safety Goals, scope note): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-4:2018 — Product development at the system level (TSR and technical safety concept): https://www.iso.org/standard/68386.html (accessed 2026-12-26)
- ISO 26262-5:2018 — Product development at the hardware level: https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- UN Regulation No. 10 — Electromagnetic compatibility (amendment series): https://unece.org/sites/default/files/2025-01/R10r6am3e.pdf (accessed 2026-12-26)
- ISO 16750-2:2023 — Road vehicles — Environmental conditions and testing — Part 2: Electrical loads: https://standards.iteh.ai/catalog/standards/iso/6ba3ffbe-bac2-4715-bdae-3e78e92681e5/iso-16750-2-2023 (accessed 2026-12-26)
- ISO 16750-4 — Road vehicles — Environmental conditions and testing — Part 4: Climatic loads: https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
