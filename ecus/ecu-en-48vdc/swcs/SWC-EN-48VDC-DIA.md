# SWC-EN-48VDC-DIA

**Parent ECU:** `ECU-EN-48VDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-48vdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-48vdc.md).

### 5.5 SWC-4: `SWC-EN-48VDC-DIA` — Diagnostics, Variant Coding and SecOC Supervisor

**Responsibility:** Implements Dem/Dcm event storage and freeze frames, authenticated variant/configuration management, SecOC/HSM key-handling boundary, UDS `0x27` vs `0x29` privilege policy and UN R156 01-series A/B OTA staging with RXSWIN reporting. Implements `REQ-48V-SEC-001..003`, `REQ-48V-DIA-001..003`, `REQ-48V-CFG-001..003`, `REQ-48V-IF-003`.

**Diagram 16 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph EXT["G3 And HSM Boundary"]
        DCM["ECU-SY-DCM And ECU-NW-DIAG"]
        HSM["ECU-SY-HSM Key Store"]
        UCM["ECU-SY-UCM OTA Campaign"]
    end
    subgraph SWC["SWC-EN-48VDC-DIA"]
        SESS["UDS Session And 0x27 0x29 Policy"]
        DID["DID And Routine Dispatcher"]
        DEMG["Dem Event And Freeze Frame"]
        CFG["Authenticated Config And RXSWIN"]
        OTA["A B Slot Staging And Rollback"]
        SEC["SecOC And Key Handle Adapter"]
    end
    DCM -->|"DoIP or CAN FD UDS"| SESS
    HSM -.->|"key handles only no private keys"| SEC
    SESS --> DID
    SESS --> OTA
    DID -->|"0x19 0x22 0x2E 0x31"| DEMG
    CFG -->|"CRC and monotonic version"| SAFE["SWC-EN-48VDC-SAFE"]
    OTA -->|"boot signature and A B switch"| SAFE
    SEC -->|"freshness values"| NET["SWC-EN-48VDC-NET"]
    DEMG -->|"events and freeze frames"| DCM
    OTA -->|"RXSWIN"| UCM
```

**Diagram 17 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Receive diagnostic or OTA request"] --> B{"Transport authenticated per policy?"}
    B -->|"DoIP path: 0x29 APCE ACR valid?"| C{"HSM certificate and revocation valid?"}
    B -->|"CAN FD legacy path: 0x27 HMAC seed key valid?"| C
    B -->|"no"| F["Fail safe: NRC 0x33 and hold converter in current state"]
    C -->|"no"| F
    C -->|"yes"| D{"Config CRC and monotonic version valid?"}
    D -->|"no"| G["Inhibit bidirectional conversion and latch U5011"]
    D -->|"yes"| E{"OTA precondition met and boot signature valid?"}
    E -->|"no"| H["Reject OTA staging and roll back previous verified slot"]
    E -->|"yes"| I["Execute DID read or routine with interlock and log event"]
    F --> DEMG["Log security event without key material"]
    G --> DEMG
    H --> DEMG
```

**Diagram 18 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "DEFAULT Session" as DEF
    state "EXTENDED Session 0x29 On DoIP" as EXT
    state "PROGRAMMING Session A B Staging" as PROG
    state "CONFIG_LOCKED Invalid Calibration" as LOCK
    state "SECURITY_LOCKOUT 0x27 Counter" as SECL
    state "ROLLBACK Restoring Previous Slot" as ROLL
    [*] --> DEF
    DEF --> EXT : "0x10 extended and 0x29 APCE ACR success"
    DEF --> SECL : "0x27 consecutive invalid key attempts"
    EXT --> DEF : "S3Server timeout or session return"
    EXT --> PROG : "OTA precondition met and 0x29 session key active"
    PROG --> DEF : "A B switch verified and RXSWIN reported"
    PROG --> ROLL : "Boot signature failure or interrupted update"
    ROLL --> DEF : "Previous verified slot restored and converter inhibited until reset"
    EXT --> LOCK : "Config CRC or monotonic version invalid"
    LOCK --> DEF : "Authenticated config rewrite and service reset"
    SECL --> DEF : "NvM lockout counter expired"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `uds_request`, `transport_id` | ISO-TP / DoIP PDU / enum | TLS (DoIP) + `0x29` or `0x27` privilege gate | `ECU-SY-DCM`, `ECU-NW-DIAG` |
| Input | `hsm_key_handle`, `cert_status`, `boot_slot_status` | handle / enum / enum | No private keys in application RAM | `ECU-SY-HSM`, `ECU-SY-BOOT` |
| Output | `dem_event`, `freeze_frame`, `security_event` | uint32 / struct / uint16 | CRC, no secret payload | `Dem`, `ECU-SY-DCM` |
| Output | `config_valid`, `ota_inhibit`, `rxswin` | bool / bool / string | Authenticated CRC + monotonic version | `SAFE`, `ECU-SY-UCM` |

| Scheduling | Period / priority | WCET *(illustrative)* | Partition / constraint |
|---|---|---|---|
| `DcmDispatchRunnable` | Event-driven on UDS request, priority P3 | <= 5 ms *(illustrative)* | Outside G1 250 us protection partition |
| `ConfigVerifyRunnable` | On boot and config write, priority P2 | <= 10 ms *(illustrative)* | HSM calls asynchronous, non-blocking |
| `DemReportRunnable` | Event-driven, priority P3 | <= 2 ms *(illustrative)* | Bounded freeze-frame buffer |

| Calibration item | Value | Status |
|---|---|---|
| `C_UDS_P2SERVER_MAX_MS` | 50 *(illustrative default)* | [D8 web evidence](../web-evidence/08-safety-cyber-ota-diagnostics.md) sourced secondary UDS timing, verify against licensed ISO 14229-2 |
| `C_UDS_S3SERVER_MS` | 5000 *(illustrative default)* | Same secondary source |
| `C_0x27_LOCKOUT_ATTEMPTS` | 3 *(illustrative)* | HMAC-SHA256 per-device seed/key fallback only |
| `C_OTA_MIN_V12_V` | 12.4 *(illustrative)* | UN R156 01 series sufficient-power precondition |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Invalid or downgraded config | CRC + monotonic version | Inhibit bidirectional conversion | `U5011` Variant coding invalid *(illustrative)*; `0x2E` authenticated rewrite |
| `0x27` brute-force attempt | NvM lockout counter | Lock security level, log event | `U5012` SecurityAccess lockout *(illustrative)*; `0x27` NRC `0x36` |
| `0x29` APCE/ACR certificate revocation failure | HSM cert chain + revocation status | Deny DoIP privilege elevation and programming | `U5013` Authentication rejected *(illustrative)*; no session key derived |
| OTA boot signature failure | HSM signature + boot counter | Rollback previous verified slot, hold converter disabled | `U2101` Boot verification failed *(illustrative)*; RXSWIN unchanged |
| Routine requested while converter live | Current-zero + 48 V contactor precondition | NRC `0x22` conditionsNotCorrect | No DTC; diagnostic log entry |

---

## 6. Consolidated DTC / UDS and DID / RID Ledger

All DTC hex codes and DID/RID numbers below are *(illustrative)* ECU-specific allocations; UDS service numbers `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E`, `0x84` follow [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) accessed 2026-12-26, and DoIP transport follows ISO 13400-2:2025.

| DTC *(illustrative)* | Owner SWC | Condition | Status / safe reaction | UDS service / DID or RID *(illustrative)* |
|---|---|---|---|---|
| `U2011` | `CONV` | Comparator overcurrent trip | Latch-off until service reset | `0x19`, `0x31` gate-driver self-test |
| `U2012` | `CONV` | 12 V bus overvoltage | Buck disable and 48 V derate request | `0x19` with freeze frame |
| `U2013` | `CONV` | Bus measurement plausibility mismatch | Inhibit bidirectional transfer | `0x22` DID `0xF1A2` |
| `U2014` | `CONV` | Power stage overtemperature cut-off | Derate then latch-off | `0x19` |
| `U3011` | `NET` | E2E or SecOC loss on power command | Zero transfer and critical rail hold | `0x19` security event |
| `U3012` | `NET` | 12 V critical reserve breach | Inhibit boost and shed non-critical loads | `0x22` DID `0xF1A3` |
| `U3013` | `NET` | 48 V actuator request exceeds state of power | Clamp `p48_envelope_w` | `0x19` |
| `U3014` | `NET` | SOTIF power-net droop trigger | Minimum-risk actuator derate | `0x19`, `0x22` DID `0xF1A4` |
| `U4011` | `SAFE` | Dual-inverted enable mismatch | Permanent latch-off until service reset | `0x31` inhibit self-test |
| `U4012` | `SAFE` | Safety bus authentication or replay fault | PWM inhibit, critical rail hold | `0x19` security event |
| `U4013` | `SAFE` | Safety task or WdgM deadline miss | Hardware comparator inhibit | `0x19` with freeze frame |
| `U4014` | `SAFE` | 48 V transient above 60 V DC boundary | Class-B boundary event and inhibit | `0x19` |
| `U5011` | `DIA` | Variant coding CRC or monotonic version invalid | Bidirectional conversion inhibited | `0x2E` authenticated rewrite, `0x22` |
| `U5012` | `DIA` | `0x27` SecurityAccess lockout | Security level denied | `0x27` NRC `0x36` |
| `U5013` | `DIA` | `0x29` APCE/ACR certificate revocation failure | DoIP privilege and programming denied | `0x29`, no `0x84` session key |
| `U2101` | `DIA` | OTA boot verification failure | A/B rollback, converter held disabled | `0x19`, RXSWIN unchanged |

**`0x27` vs `0x29` policy statement:** `0x29` Authentication (APCE/ACR, mutual authentication, derived session key for `0x84` SecuredDataTransmission) is mandatory on the DoIP and OTA programming path; `0x27` SecurityAccess remains an HMAC-SHA256 per-device seed/key fallback on the legacy CAN FD workshop path *(illustrative calibration)*. They use distinct security levels, distinct keys and distinct NvM lockout counters. This implements the coexistence/migration gap identified in [D8 web evidence](../web-evidence/08-safety-cyber-ota-diagnostics.md) G-D8-01, where ISO 15765-4 is reported to deprecate `0x27` for new designs while `0x27` remains in ISO 14229-1:2026 and dominates fielded tools.

---

## Reality Cross-Check

| Claim in this dossier | Primary-source reality | Implication / gap |
|---|---|---|
| LV 124 electrical-load qualification for the 48 V / 12 V ECU | [LV 124 test overview](https://www.testxchange.com/magazine/lab-tests-lv-124/) states explicitly that LV 124 refers to passenger cars with a **12 V** on-board supply and that cars with a **48 V** vehicle electrical system are tested to **LV 148** (accessed 2026-12-26); [LV 124 E-series list](https://dewesoft.com/blog/electrical-testing-of-automotive-components) enumerates E-09 reset, E-10 short interruptions, E-11 start pulses, E-13/E-14 pin/connector interruption, E-15 reverse polarity, E-16 ground offset, E-17 short circuit, E-18 insulation, E-19 quiescent current, E-20 dielectric strength, E-21 backfeeds and E-22 overcurrents. | Split the qualification matrix: LV 124 E-01…E-23 on the 12 V Terminal 30 interface, LV 148 on the 48 V Terminal 40 interface; do not claim a single LV 124 pass covers both nets. Exact LV 148 pulse amplitudes remain *(assumption)* pending OEM test spec. |
| 48 V power-stage semiconductor class | [D1 web evidence](../web-evidence/01-powertrain-propulsion.md) G-06 and [S-37 TI protection note](https://www.ti.com/lit/an/sluaay2/sluaay2.pdf): 48 V BSG uses **low-voltage MOS power stages**, while SiC is the 400/800 V HV traction domain; [ZF AxTrax 2 fact sheet](https://www.zf.com/public/org/ZF_AxTrax_2_FactSheet_EN_WEB_84284.pdf) documents the HV eAxle separately (accessed 2026-12-26). | `ECU-EN-48VDC` must use low-voltage MOS devices, not SiC; DESAT/SCWT numbers from HV SiC analyses must not be copied into the 48 V FMEA. |
| 48 V active chassis load and shared 12 V logic supply | [D2 G13](../web-evidence/02-chassis-braking-dynamics.md) cites [NHTSA 48 V active suspension bulletin](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf) (12 V Terminal 30 logic, 48 V Terminal 40 power, ~2.0 kW peak 48 V motor, 5 ms control signals) and [Schaeffler ATZ Mechatronic Roll Control](https://www.schaeffler.com/remotemedien/media/_shared_media/08_media_library/01_publications/schaeffler_2/technicalpaper_1/download_1/ATZ_Mechatronic-Roll-Controll.pdf) (>1.5 kW peak per axle) (accessed 2026-12-26). | A shared 12 V eFuse fault can disable both logic and backup across axle controllers; `REQ-48V-SAF-001` and `REQ-48V-IF-002` therefore mandate separate critical-rail eFuse and 48 V envelope clamping within the 5 ms chassis cycle. |
| 48 V touch / voltage class | [ISO 6469-3:2021](https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-1) and [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) set 60 V DC / 30 V AC RMS as the de-energised touch-safe boundary and 100 Ω/V DC / 500 Ω/V AC isolation floors for class B2 (accessed 2026-12-26). | 48 V nominal sits below 60 V DC, but regenerative or load-dump transients can cross it; `REQ-48V-SAF-004` keeps class-B classification open pending OEM bus-transient measurement rather than assuming permanent class A. |
| EMC baseline | [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) and [UN R10 07 series](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf), in force 2025-06-12, specify 30 V/m >90 % of 20–2000 MHz (min 25 V/m), 10 V/m >90 % of 2000–6000 MHz (min 8 V/m) and BCI 60/50 mA for vehicle field / ALSE methods; [WP.29-2024/90](https://unece.org/sites/default/files/2025-01/ECE-TRANS-WP.29-2024-90e_1.pdf) documents immunity test methods (accessed 2026-12-26). | The bidirectional MOS stage is a broadband switching noise source on both 48 V and 12 V harnesses; EMC filter and BCI immunity must be co-designed with the 250 us *(illustrative)* control loop, not added after layout freeze. |
| 12 V supply window and parked current | [ISO 16750-2:2023 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) gives code A 6–16 V, 18 V / 60 min long-term overvoltage, load dump Test A 79–101 V (0.5–4 Ω, 40–400 ms) and Test B clamped 27–35 V; [D4 web evidence](../web-evidence/04-body-comfort-lighting.md) G-01 cites <100 µA per 12 V ECU production targets measured per LV 124 E-19 (accessed 2026-12-26). | The catalogue's mA-class quiescent assumptions are not production-competitive; `REQ-48V-ENV-004` sets a <100 µA target and separates static sleep from periodic 48 V monitoring bursts. |
| OTA, RXSWIN and diagnostic privilege | [UN R156 01 series](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) in force 2026-06-04 and [UN R155](https://unece.org/sites/default/files/2021-03/R155e.pdf) [2025/5] require update authenticity/integrity, RXSWIN and rollback to safe state; [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) retains `0x27` and `0x29` (originated 2020), while [UDS 0x27 vs 0x29 analysis](https://simmasoftware.com/uds-security-access-authentication) reports ISO 15765-4 deprecating `0x27` for new designs (accessed 2026-12-26). | Do not specify `0x29` alone and break legacy workshop tools, nor specify `0x27` alone on DoIP; `REQ-48V-SEC-002` codifies `0x29` on DoIP/OTA with `0x27` HMAC fallback on CAN FD and no shared keys. |
| FFI between 48 V conversion and 12 V critical rail | [ISO 26262-9:2018 Clause 5.4.9/Table 1](https://www.iso.org/standard/69675.html) governs freedom from interference between elements of different ASIL; [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) Scope excludes shock/fire unless caused by E/E malfunction (accessed 2026-12-26). | Shared housing, coolant and 12 V supply create common-cause paths; safety evidence rests on comparator hardware trip, dedicated critical-rail eFuse and dual-inverted PWM storage, not solely on software partitioning. |

**Open calibration ledger:** (1) Vehicle HARA, safety-goal ASIL allocation and FTTI for 48 V overcurrent and 12 V overvoltage trips; (2) OEM LV 148 48 V transient profile and 48 V voltage-class-B transient ceiling relative to 60 V DC; (3) converter power class, bidirectional efficiency, switching frequency and EMI filter corner; (4) 48 V state-of-power algorithm and actuator power-envelope hysteresis versus the 5 ms chassis cycle; (5) LV 124 E-19 parked-current budget split between static sleep and periodic 48 V wake; (6) ISO 21448:2022 SOTIF droop trigger thresholds feeding `ECU-AD-ODD` and `ECU-CH-ARS`; (7) concrete DTC/DID/RID allocation and `0x27`/`0x29` security-level matrix to the OEM diagnostic specification.

---

## References

- UN Regulation No. 10, 07 series of amendments (in force 2025-06-12) — EMC of vehicles and electronic sub-assemblies: https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
- EUR-Lex, Regulation (EU) 2026/2583 (UN R10 07-series alignment, immunity field strengths): https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- UNECE WP.29-2024/90e — EMC immunity test methods (BCI, ALSE, reverberation): https://unece.org/sites/default/files/2025-01/ECE-TRANS-WP.29-2024-90e_1.pdf (accessed 2026-12-26)
- ISO 16750-2:2023 — Road vehicles — Environmental conditions and testing for electrical and electronic equipment — Part 2: Electrical loads: https://www.iso.org/standard/76119.html and preview https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf (accessed 2026-12-26)
- LV 124 electrical component test overview (E-11 start pulses, 12 V scope, LV 148 for 48 V systems): https://www.testxchange.com/magazine/lab-tests-lv-124/ (accessed 2026-12-26)
- LV 124 E-series electrical test catalog (E-09…E-22): https://dewesoft.com/blog/electrical-testing-of-automotive-components (accessed 2026-12-26)
- ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety (60 V DC / 30 V AC boundary, 100 Ω/V DC / 500 Ω/V AC): https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-1 and https://www.iso.org/standard/81746.html (accessed 2026-12-26)
- UN Regulation No. 100, Revision 3 — Electric powertrain safety: https://unece.org/sites/default/files/2024-01/R0100r3e.pdf (accessed 2026-12-26)
- ISO 26262-3:2018 — Concept phase (HARA, Safety Goals, scope): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-4:2018 — Product development at the system level: https://www.iso.org/standard/68386.html (accessed 2026-12-26)
- ISO 26262-5:2018 — Product development at the hardware level: https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO 26262-9:2018 — Safety analyses, Clause 5.4.9/Table 1 (freedom from interference): https://www.iso.org/standard/69675.html (accessed 2026-12-26)
- ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/70939.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- UN Regulation No. 155 — Cybersecurity and cybersecurity management system [2025/5]: https://unece.org/sites/default/files/2021-03/R155e.pdf (accessed 2026-12-26)
- UN Regulation No. 156, 01 series (in force 2026-06-04) — Software updates and software update management system: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- ISO 24089:2023 — Road vehicles — Software update engineering: https://www.iso.org/standard/83482.html (accessed 2026-12-26)
- ISO 14229-1:2026 — Unified diagnostic services — Part 1: Application layer (Edition 4; `0x27` SecurityAccess and `0x29` Authentication): https://www.iso.org/standard/87962.html (accessed 2026-12-26)
- UDS SecurityAccess (`0x27`) vs Authentication (`0x29`) implementation analysis: https://simmasoftware.com/uds-security-access-authentication (accessed 2026-12-26)
- AUTOSAR R24-11 — SWS CommunicationManagement (MACsec, E2E, signal-to-service translation): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf (accessed 2026-12-26)
- NHTSA technical service bulletin — 48 V active suspension / electromechanical roll stabilisation (12 V Terminal 30 logic, 48 V Terminal 40 power, 5 ms control cycle, 2.0 kW peak motor): https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf (accessed 2026-12-26)
- Schaeffler ATZ Mechatronic Roll Control — >1.5 kW peak per axle on 48 V: https://www.schaeffler.com/remotemedien/media/_shared_media/08_media_library/01_publications/schaeffler_2/technicalpaper_1/download_1/ATZ_Mechatronic-Roll-Controll.pdf (accessed 2026-12-26)
- ZF AxTrax 2 integrated and modular e-Axle fact sheet (HV traction domain separation): https://www.zf.com/public/org/ZF_AxTrax_2_FactSheet_EN_WEB_84284.pdf (accessed 2026-12-26)
- Texas Instruments, Choosing Appropriate Protection Approach for IGBT and SiC Power Modules (SLUAAY2): https://www.ti.com/lit/an/sluaay2/sluaay2.pdf (accessed 2026-12-26)
