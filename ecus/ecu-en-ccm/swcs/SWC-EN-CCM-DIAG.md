# SWC-EN-CCM-DIAG

**Parent ECU:** `ECU-EN-CCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ccm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ccm.md).

### 5.4 SWC-3: `SWC-EN-CCM-DIAG` — Diagnostics, Security Boundary and OTA Staging

**Responsibility:** Owns Dem event reporting with freeze frame, UDS `0x10`/`0x14`/`0x19`/`0x22`/`0x27`/`0x29`/`0x2E`/`0x31`, `0x29` Authentication boundary (distinct from legacy `0x27` SecurityAccess), SecOC freshness key handles, authenticated calibration CRC/version and A/B OTA rollback coordination. Implements `REQ-CCM-DIA-001..003`, `REQ-CCM-SEC-002..003`, `REQ-CCM-CFG-003`, `REQ-CCM-FUN-003`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph EXT["Diagnostic And Update Boundaries"]
        TEST["DoIP Tester"]
        HSM["ECU-SY-HSM"]
        BOOT["ECU-SY-BOOT"]
    end
    subgraph SWC["SWC-EN-CCM-DIAG"]
        DCM["Dcm Service Dispatcher"]
        AUTH["UDS 0x29 Authentication Gate"]
        DEM["Dem Event And Freeze Frame"]
        CFG["Authenticated Config CRC"]
        OTA["A B Slot Staging And Rollback"]
        SEC["SecOC Freshness And Monitor"]
    end
    TEST --> DCM
    DCM --> AUTH
    AUTH -->|"HSM challenge response"| HSM
    DCM --> DEM
    DCM --> CFG
    DCM --> OTA
    OTA --> BOOT
    SEC --> DEM
    CFG -->|"config_valid"| SAFE["SWC-EN-CCM-SAFE"]
```

**Diagram 16 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Receive UDS request over DoIP"] --> B{"HV contactors open and PARK and IG_OFF?"}
    B -->|"no"| N["Return NRC 0x22 conditions not correct and inhibit routine"]
    B -->|"yes"| C{"Service requires elevated privilege?"}
    C -->|"no"| D["Allow 0x19 and 0x22 read services"]
    C -->|"yes"| E{"UDS 0x29 Authentication via HSM passed?"}
    E -->|"no"| Z["FAIL_SAFE Deny 0x2E 0x31 and log security event"]
    E -->|"yes"| F{"Config CRC and monotonic version valid?"}
    F -->|"no"| Y["Inhibit HV enable and latch U4011"]
    F -->|"yes"| G["Execute 0x2E or 0x31 or A B OTA staging"]
    Y --> Z
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant TST as "DoIP Tester"
    participant DCM as "Dcm Dispatcher"
    participant AUTH as "UDS 0x29 Gate"
    participant HSM as "ECU-SY-HSM"
    participant SAFE as "SWC-EN-CCM-SAFE"
    participant DEM as "Dem"
    TST->>DCM: "0x31 RoutineControl lock self test"
    DCM->>DCM: "Check PARK IG_OFF contactors open"
    DCM->>AUTH: "Privilege check"
    AUTH->>HSM: "Challenge response verification"
    HSM-->>AUTH: "Authentication passed"
    AUTH->>DCM: "Unlock routine"
    DCM->>SAFE: "Request lock self test"
    alt "Contactors closed or 0x29 failed"
        DCM->>TST: "NRC 0x22 or 0x34"
        DCM->>DEM: "Log security or precondition event"
    end
```

**Diagram 18 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "DEFAULT Session" as DEF
    state "EXTENDED Session" as EXT
    state "AUTH_PENDING 0x29 Challenge" as AP
    state "AUTH_UNLOCKED" as UNL
    state "ROUTINE_ACTIVE" as RUN
    state "OTA_STAGED A B" as OTA
    state "SECURITY_LOCKED" as LCK
    [*] --> DEF
    DEF --> EXT : "0x10 DiagnosticSessionControl"
    EXT --> AP : "Elevated service requested"
    AP --> UNL : "HSM challenge response valid"
    AP --> LCK : "Authentication failed"
    UNL --> RUN : "0x31 routine with HV open"
    UNL --> OTA : "Signed A B image staged"
    RUN --> EXT : "Routine complete"
    OTA --> DEF : "Boot rollback or slot switch"
    LCK --> DEF : "Session timeout and event latched"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `uds_request`, `ota_image`, `config_item` | UDS PDU / signed blob / CRC struct | DoIP + `0x29` Authentication + HSM signature | Tester / `ECU-SY-BOOT` |
| Input | `fault_event`, `tls_profile_event`, `secoc_fault` | Dem event ID + freeze frame | Debounce + counter | `SWC-EN-CCM-PILOT`, `SWC-EN-CCM-SAFE` |
| Output | `config_valid`, `diagnostic_inhibit` | bool / bool | CRC + monotonic version | `SWC-EN-CCM-SAFE`, `SWC-EN-CCM-PILOT` |
| Output | `security_event` | uint16 enum | No key or billing secret payload | `ECU-SY-SOC` via gateway |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `DcmDispatchRunnable` | Event-driven, P3 | <= 1 ms *(illustrative)* | Non-blocking HSM calls |
| `DemReportRunnable` | 100 ms *(illustrative)* | <= 150 us *(illustrative)* | Freeze frame ring buffer, fixed size |
| `ConfigCheckRunnable` | On boot + on `0x2E`, P2 | <= 300 us *(illustrative)* | CRC32 + version monotonic check |

| Calibration item | Value | Status |
|---|---|---|
| `C_UDS_AUTH_SERVICE` | `0x29` Authentication; `0x27` SecurityAccess legacy only | ISO 14229-1:2026 baseline, [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) |
| `C_OTA_PRECOND_SOC_PCT` | >= 30 *(illustrative)* | `REQ-EN-SEC-004` |
| `C_OTA_PRECOND_LV_V` | >= 12.4 *(illustrative)* | `REQ-EN-SEC-004` |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Variant coding CRC or version invalid | CRC32 + monotonic counter | Inhibit HV enable, default safe gate | `U4011` Variant coding invalid *(illustrative)*; `0x2E` authenticated rewrite |
| OTA boot / signature verification failure | HSM signature + boot counter | Rollback previous verified slot | `U2101` Boot verification failed *(illustrative)* |
| SecOC freshness or replay fault | Counter + MAC verification | Discard command, inhibit on repeated loss | `U4012` SecOC authentication failure *(illustrative)* |
| UDS routine requested while HV live | Contactor + current-zero precondition | NRC `0x22`, no routine execution | Diagnostic log entry only |

### 5.5 SWE.4 MISRA/CERT-oriented C guard (illustrative)

```c
/* MISRA C:2025 / CERT C oriented: bounded, no dynamic memory, explicit init */
#include <stdint.h>
#include <stdbool.h>

#define CCM_CP_FREQ_MIN_HZ 950U   /* illustrative: 1 kHz +/- 5 % */
#define CCM_CP_FREQ_MAX_HZ 1050U  /* illustrative */

typedef struct {
    uint16_t duty_pct;
    uint16_t freq_hz;
    uint8_t  cp_state;
    bool     pp_valid;
} CcmPilotType;

/* Returns false and forces zero ceiling on any invalid pilot input. */
bool Ccm_DeriveCpLimit(const CcmPilotType *pilot, uint16_t *limit_a)
{
    bool ok = false;
    uint16_t lim = 0U;

    if ((pilot != NULL) && (limit_a != NULL)) {
        if ((pilot->freq_hz >= CCM_CP_FREQ_MIN_HZ) &&
            (pilot->freq_hz <= CCM_CP_FREQ_MAX_HZ) &&
            pilot->pp_valid) {
            if ((pilot->duty_pct >= 10U) && (pilot->duty_pct <= 85U)) {
                lim = (uint16_t)((30U * pilot->duty_pct) / 50U); /* D x 0.6 A */
                ok = true;
            } else if ((pilot->duty_pct > 85U) && (pilot->duty_pct <= 96U)) {
                lim = (uint16_t)((5U * (pilot->duty_pct - 64U)) / 2U); /* (D-64) x 2.5 A */
                ok = true;
            } else if ((pilot->duty_pct > 96U) && (pilot->duty_pct <= 97U)) {
                lim = 80U;
                ok = true;
            } else {
                lim = 0U; /* 5 % digital comms or out-of-range -> no analogue ceiling */
            }
        }
        *limit_a = lim;
    }
    return ok;
}
```

---

## 6. Consolidated DTC / UDS and DID / RID Ledger

All hex DTC/DID/RID codes below are *(illustrative)* ECU-specific allocations unless the UDS service number is cited from ISO 14229-1:2026; `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31` follow the D6 diagnostic baseline (`REQ-EN-DIA-001..003`). `0x27` is legacy SecurityAccess and `0x29` is Authentication.

| DTC *(illustrative)* | Owner SWC | Condition | Status / safe reaction | UDS service / DID or RID *(illustrative)* |
|---|---|---|---|---|
| `U1011` | `PILOT` | CP pilot invalid (frequency, duty or state E/F) | `cp_limit_a = 0`, hardware inhibit | `0x19`, DID `0xF1C1` |
| `U1012` | `PILOT` | PP resistance coding invalid | Contactor enable inhibited | `0x19`, `0x22` DID `0xF1C2` |
| `U1013` | `PILOT` | ISO 15118-20 offered over TLS 1.2 / plaintext | Reject ceiling, security event | `0x19` security event |
| `U1014` | `PILOT` | EVCC signed ceiling conflicts with CP limit | Clamp to minimum envelope | `0x19`, `0x22` |
| `U2011` | `SAFE` | HVIL channel mismatch or open during charge | Hardware latch-off < 20 ms *(illustrative)* | `0x19` with freeze frame |
| `U2012` | `SAFE` | Port lock stall or false-open | Inhibit contactor enable | `0x31` lock self-test |
| `U2013` | `SAFE` | Port overtemperature or drain ingress | Derate then trip | `0x19`, DID `0xF1C3` |
| `U2014` | `SAFE` | Dual-inverted safety enable mismatch | Permanent inhibit until service reset | `0x31` inhibit self-test |
| `U2015` | `SAFE` | Isolation below ISO 6469-3 / UN R100 floor | Hard-wired HV shutdown request | `0x19`, DID `0xF1C4` |
| `U4011` | `DIAG` | Variant coding CRC / version invalid | HV enable inhibited | `0x2E`, `0x22` |
| `U4012` | `DIAG` | SecOC freshness / replay fault | Discard command, safe state on repeated loss | `0x19` |
| `U2101` | `DIAG` | OTA boot / signature verification failure | Rollback previous verified slot | `0x19` (`REQ-EN-SEC-004`) |

---

## Reality Cross-Check

| Claim in this dossier | Primary-source reality | Implication / gap |
|---|---|---|
| CP 1 kHz PWM, 5 % duty for digital comms, current mapping and PP coding | [IEC 61851-1:2017](https://webstore.iec.ch/en/publication/33644) Annex A/B and [SAE J1772-2017 public copy](https://downloads.regulations.gov/FHWA-2022-0008-0402/attachment_1.pdf) Table 5 (accessed 2026-12-26): 1 kHz nominal, `D x 0.6 A` for 10 %..85 %, `(D - 64) x 2.5 A` for 85 %..96 %, 80 A for 96 %..97 %, 5 % (3 %..7 % window) = digital communication required, 0 A outside valid bands; PP resistor coding in Annex B. | `C_CP_DEBOUNCE_MS <= 20 ms` and FTTI < 20 ms *(illustrative)* are not IEC-mandated; IEC 61851-1 Annex A response sequences and PP resistor tolerances must be calibrated per selected inlet and EVSE test matrix. |
| HV shock / isolation / de-energization authority | [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) and [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) / [EUR-Lex 2024/1955](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng) (accessed 2026-12-26): >= 100 ohm/V DC, >= 500 ohm/V AC (500 ohm/V combined AC/DC unless extra AC protection); unmated connector <= 30 V AC / 60 V DC within 1 s or <= 0.2 J with touch current <= 2 mA AC / 10 mA DC. | The CCM port HVIL and lock are one input to the UN R100 isolation and de-energization case; final isolation trip margin, Annex 5A measurement method and contactor weld detection remain OEM calibration items. |
| ISO 15118 EVCC/SECC TLS split | [ISO 15118-20:2022 full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) `[V2G20-1235]`, `[V2G20-1237]`, `[V2G20-1264]`, `[V2G20-2359]`, `[V2G20-2362]` and [CharIN TLS implementation guide](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf) (accessed 2026-12-26): EVCC = TLS client; `-20` mandates TLS 1.3 mutual X.509; `-2` PnC uses TLS 1.2; `-20` shall not be offered over TLS 1.2 or plaintext. The 01c protocol matrix bundled `-2`/`-20` under TLS 1.3, which was incorrect. | `REQ-CCM-SEC-001` enforces the split at the G3→G2 boundary; CCM remains pilot/interlock authority and never hosts the SECC role or TLS endpoint. Certificate chain and OCSP/CRL caching stay with `ECU-EN-ISO15118` / `ECU-SY-HSM`. |
| V2L vs V2G variant treatment | [D6 web evidence §2.9](../web-evidence/06-energy-charging-thermal.md) (accessed 2026-12-26): production V2L is ~3.6–3.7 kW AC while V2G via ISO 15118-20 is standards-ready but has low cross-brand interoperability and needs grid-code certification and certified metering. | `REQ-CCM-CFG-002` and `UC-CCM-005` separate the two; port-lock/interlock design must prevent V2L AC export from being mistaken for grid-tied V2G authorisation. |
| Historical catalogue placement | [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) `WEB-A19`: `ZCU-RR`, S32K3 class, CAN FD, ISO 15118, SecOC, ASIL-D. | Placement is consistent with production charge-port regional I/O, but the catalogue's ISO 15118 entry is corrected to an EVCC ceiling interface to `HPC-CENTRAL`, not an on-port SECC stack. |

**Open calibration ledger:** (1) Vehicle HARA and FTTI for CP/PP/HVIL/port-thermal trips; (2) PP resistor tolerance and cable current-coding table for `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001`; (3) IEC 61851-1 Annex A dynamic duty-change response timing; (4) port overtemperature and drain-ingress thresholds with thermistor placement; (5) V2L adapter vs V2G port-authorisation interlock matrix and regional grid-code scope; (6) concrete DTC/DID/RID allocation to OEM diagnostic specification and ISO 14229-1:2026 `0x29` authentication catalogue.

---

## References

- IEC 61851-1:2017 — Electric vehicle conductive charging system — Part 1: General requirements, Annex A (control pilot) and Annex B (proximity): https://webstore.iec.ch/en/publication/33644 ; preview https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf (accessed 2026-12-26)
- SAE J1772 OCT2017 public copy — Table 5 control pilot duty cycle definition and vehicle isolation note: https://downloads.regulations.gov/FHWA-2022-0008-0402/attachment_1.pdf (accessed 2026-12-26)
- IEC 62196-3:2022 — DC and AC/DC pin and contact-tube vehicle couplers: https://standards.iteh.ai/catalog/standards/iec/86e054c8-de5a-4cb4-a814-907ad14f18cb/iec-62196-3-2022 (accessed 2026-12-26)
- ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety (100 ohm/V DC, 500 ohm/V AC, de-energization): https://www.iso.org/standard/81746.html ; catalog https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-2021 (accessed 2026-12-26)
- UN Regulation No. 100, Revision 3 — Electric power train safety, paras 5.1.1–5.1.3, Annex 5A: https://unece.org/sites/default/files/2024-01/R0100r3e.pdf ; consolidated EUR-Lex 2024/1955 https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng (accessed 2026-12-26)
- ISO 15118-20:2022 — Vehicle to grid communication interface — Part 20: https://www.iso.org/standard/77845.html ; public copy with `[V2G20-1235]`, `[V2G20-1237]`, `[V2G20-1264]`, `[V2G20-2359]`, `[V2G20-2362]`: https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf (accessed 2026-12-26)
- ISO 15118-20:2022/Amd 1:2026 — AC DER, MCS and improved security concept: https://www.iso.org/standard/87920.html (accessed 2026-12-26)
- CharIN implementation guide for TLS with ISO 15118 — avoidance and handling of wrong implementations: https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf (accessed 2026-12-26)
- ISO 26262-3:2018 (HARA and scope), ISO 26262-4:2018 (TSR), ISO 26262-5:2018 (hardware): https://www.iso.org/standard/68385.html ; https://www.iso.org/standard/68386.html ; https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- AUTOSAR R26-11 — Classic Platform Diagnostic Communication Manager: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)
- UN Regulation No. 10, 07 series — Electromagnetic compatibility: https://eur-lex.europa.eu/eli/reg/2026/2583/oj ; https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
- ISO 16750-2:2023 — Electrical loads; ISO 16750-4 — Climatic loads: https://www.iso.org/standard/76119.html ; https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
