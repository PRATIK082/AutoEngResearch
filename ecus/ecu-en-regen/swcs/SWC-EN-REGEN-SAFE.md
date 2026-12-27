# SWC-EN-REGEN-SAFE

**Parent ECU:** `ECU-EN-REGEN`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-regen.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-regen.md).

### 5.4 SWC-3: `SWC-EN-REGEN-SAFE` — E2E/SecOC, Plausibility, Diagnostics and OTA

**Responsibility:** Supervises E2E/SecOC on regen and stability PDUs, dual-channel torque plausibility, fail-safe zero-torque arbitration, Dem freeze-frame reporting, `0x29` Authentication boundary and authenticated A/B OTA rollback. Implements `REQ-REG-SAF-002..003`, `REQ-REG-SEC-001..002`, `REQ-REG-DIA-001..002`, `REQ-REG-CFG-002`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph BUS["CAN FD And Diagnostic Boundary"]
        CAN["Safety Relevant CAN FD PDUs"]
        TST["DoIP Tester And HSM"]
        BOOT["ECU-SY-BOOT"]
    end
    subgraph SWC["SWC-EN-REGEN-SAFE"]
        E2EV["E2E And SecOC Verifier"]
        DUAL["Dual Torque Channel Check"]
        ZERO["Zero Torque Fail Safe Arbiter"]
        DEM["Dem And Freeze Frame"]
        AUTH["UDS 0x29 Authentication"]
        CFG["Config CRC And OTA Staging"]
    end
    CAN --> E2EV
    E2EV --> DUAL
    DUAL --> ZERO
    ZERO -->|"zero_torque_req"| MCU["ECU-PT-MCU"]
    ZERO -->|"friction_fill_req"| EBCM["ECU-CH-EBCM"]
    E2EV --> DEM
    TST --> AUTH
    AUTH --> CFG
    CFG --> BOOT
    CFG -->|"config_valid"| ZERO
```

**Diagram 16 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Supervise safety PDUs and torque channels"] --> B{"E2E CRC counter and SecOC MAC valid?"}
    B -->|"no"| Z["FAIL_SAFE Zero regen torque and friction fill"]
    B -->|"yes"| C{"Dual torque channels agree within calibrated tolerance?"}
    C -->|"no"| Z
    C -->|"yes"| D{"Config CRC and monotonic version valid?"}
    D -->|"no"| Z
    D -->|"yes"| E{"Dem freeze frame and security event captured?"}
    E -->|"no"| F["Log event without blocking safety path"]
    E -->|"yes"| G["Allow blended regen command"]
    F --> G
    Z --> DEM["Latch DTC and driver warning"]
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant CAN as "CAN FD Bus"
    participant SAF as "SWC-EN-REGEN-SAFE"
    participant BL as "SWC-EN-REGEN-BLEND"
    participant TST as "DoIP Tester"
    participant HSM as "ECU-SY-HSM"
    participant DEM as "Dem"
    CAN->>SAF: "regen_torque_req and motor_torque_actual E2E SecOC"
    SAF->>SAF: "Verify CRC counter MAC and dual channel"
    alt "E2E or SecOC fault"
        SAF->>BL: "Zero regen gate"
        SAF->>DEM: "Latch U3011 with freeze frame"
    else "Valid"
        SAF->>BL: "Plausibility gate passed"
    end
    TST->>SAF: "0x2E regen map write request"
    SAF->>HSM: "UDS 0x29 challenge response"
    HSM-->>SAF: "Authentication verified"
    SAF->>SAF: "CRC and monotonic version check"
```

**Diagram 18 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "MONITORING Active" as MON
    state "FAULT_PENDING Debounce" as PEN
    state "ZERO_REGEN_SAFE" as ZERO
    state "SERVICE_AUTH 0x29" as AUTH
    state "OTA_STAGED A B" as OTA
    state "SERVICE UDS Session" as SRV
    [*] --> MON
    MON --> PEN : "E2E or plausibility anomaly"
    PEN --> MON : "Anomaly cleared before debounce"
    PEN --> ZERO : "Debounce expired"
    ZERO --> SRV : "Standstill and UDS 0x29 unlocked"
    SRV --> MON : "Fault cleared and service reset"
    ZERO --> MON : "Fault cleared and service reset"
    MON --> AUTH : "0x29 Authentication requested"
    AUTH --> OTA : "Signed A B image staged"
    OTA --> MON : "Rollback or verified slot switch"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `regen_torque_req`, `motor_torque_actual`, `bms_charge_limit`, `stability_slip_limit` | Nm / A / enum | E2E CRC + counter + SecOC MAC | CAN FD safety PDUs |
| Input | `uds_request`, `config_item`, `ota_image` | UDS PDU / CRC struct / signed blob | `0x29` Authentication + HSM signature | Tester / `ECU-SY-BOOT` |
| Output | `zero_torque_gate`, `friction_fill_req` | bool / bool | Independent from BLEND path | `SWC-EN-REGEN-BLEND`, `ECU-CH-EBCM` |
| Output | `regen_fault_event`, `security_event` | uint16 enum + freeze frame | Dem event, no secrets | `ECU-SY-SOC` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `SafetySupervisorRunnable` | 5 ms *(illustrative)*, highest priority | <= 180 us *(illustrative)* | No blocking HSM or diagnostic call |
| `DemReportRunnable` | 100 ms *(illustrative)*, P3 | <= 150 us *(illustrative)* | Fixed-size freeze-frame buffer |

| Calibration item | Value | Status |
|---|---|---|
| `C_E2E_TIMEOUT_MS` | 50 *(illustrative)* | `REQ-REG-SAF-002` |
| `C_UDS_AUTH_SERVICE` | `0x29` Authentication; `0x27` legacy SecurityAccess | ISO 14229-1:2026 baseline |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E CRC/counter or SecOC MAC fault | E2E + SecOC verification | Zero regen + friction fill | `U3011` Regen safety PDU fault *(illustrative)*; `0x19` |
| Dual torque channel mismatch | Independent torque comparison | Zero regen + friction fill | `U3012` Torque plausibility fault *(illustrative)*; `0x31` self-test |
| Config CRC / version invalid | CRC32 + monotonic counter | Friction-only braking | `U4011` Variant coding invalid *(illustrative)*; `0x2E` |
| OTA boot signature failure | HSM signature + boot counter | Rollback previous verified slot | `U2101` Boot verification failed *(illustrative)* |

### 5.5 SWE.4 MISRA/CERT-oriented C guard (illustrative)

```c
/* MISRA C:2025 / CERT C oriented: saturating bounded envelope clamp */
#include <stdint.h>
#include <stdbool.h>

typedef struct {
    uint16_t bms_limit_nm;
    uint16_t thermal_ceiling_nm;
    uint16_t motor_ceiling_nm;
    uint16_t stability_ceiling_nm;
    bool     e2e_valid;
    bool     abs_override;
} RegenEnvelopeType;

/* Safe state: returns 0 Nm whenever supervision is invalid or ABS overrides. */
uint16_t Regen_ClampTorque(const RegenEnvelopeType *env)
{
    uint16_t ceiling = 0U;

    if ((env != NULL) && env->e2e_valid && (!env->abs_override)) {
        ceiling = env->bms_limit_nm;
        if (env->thermal_ceiling_nm < ceiling) {
            ceiling = env->thermal_ceiling_nm;
        }
        if (env->motor_ceiling_nm < ceiling) {
            ceiling = env->motor_ceiling_nm;
        }
        if (env->stability_ceiling_nm < ceiling) {
            ceiling = env->stability_ceiling_nm;
        }
    }
    return ceiling;
}
```

---

## 6. Consolidated DTC / UDS and DID / RID Ledger

All hex DTC/DID/RID codes below are *(illustrative)* ECU-specific allocations unless the UDS service number is cited from ISO 14229-1:2026; `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31` follow the D6 diagnostic baseline (`REQ-EN-DIA-001..002`). `0x27` is legacy SecurityAccess and `0x29` is Authentication.

| DTC *(illustrative)* | Owner SWC | Condition | Status / safe reaction | UDS service / DID or RID *(illustrative)* |
|---|---|---|---|---|
| `U1011` | `ENV` | BMS envelope E2E loss or stale | Zero regen + friction fill | `0x19`, DID `0xF1D1` |
| `U1012` | `ENV` | Cell temperature outside charge window | Zero regen + friction fill | `0x19`, `0x22` DID `0xF1D2` |
| `U1013` | `ENV` | G3 thermal advisory lost | Local fallback ceiling | `0x19` |
| `U2011` | `BLEND` | Regen torque plausibility or feedback mismatch | Zero regen + closed-loop friction fill | `0x19`, DID `0xF1D3` |
| `U2012` | `BLEND` | ABS/ESC regen override active | Friction-only braking | `0x19` with freeze frame |
| `U2013` | `BLEND` | Friction fill shortfall | Driver warning + brake assist | `0x19`, `0x31` blend self-test |
| `U3011` | `SAFE` | E2E CRC/counter or SecOC MAC fault | Zero regen within FTTI *(illustrative)* | `0x19` |
| `U3012` | `SAFE` | Dual torque channel mismatch | Zero regen + friction fill | `0x31` plausibility self-test |
| `U4011` | `SAFE` | Variant coding / α map CRC invalid | Friction-only braking | `0x2E`, `0x22` |
| `U2101` | `SAFE` | OTA boot / signature verification failure | Rollback previous verified slot | `0x19` (`REQ-EN-SEC-004`) |

---

## Reality Cross-Check

| Claim in this dossier | Primary-source reality | Implication / gap |
|---|---|---|
| `ECU-EN-REGEN` as a separate `EDGE-LOCAL / VCU` ASIL-D entry with < 20 ms torque update | [UN R13-H 02 series](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502) paras 5.2.6, 5.2.7, 5.2.18, 5.2.22.2 (accessed 2026-12-26) define Category A/B regenerative braking and phasing conditions; [TRL investigation](https://www.trl.co.uk/uploads/trl/documents/PPR582.pdf) and [Chalmers blending study](https://odr.chalmers.se/server/api/core/bitstreams/7c015d06-9139-47d1-a877-01eda5b32b54/content) (accessed 2026-12-26) document ABS removal of regen torque and closed-loop friction compensation; [D6 web evidence §2.5](../web-evidence/06-energy-charging-thermal.md) flags the boundary as `G-D6-05`. | The catalogue entry is correctly modelled as a **torque-arbiter function** on `ECU-PT-VCU` with no separate converter hardware, but the < 20 ms torque update and ASIL-D allocation are *(illustrative)* pending OEM brake HARA, UN R13-H brake-distribution evidence and brake-supplier FFI sign-off (`MOD-EN-REG-ENV`). |
| Friction fallback and all-wheel braking distribution | UN R13-H 5.2.7 permits regenerative phasing only when variations in regenerative torque are automatically compensated and the phased braking acts on all wheels; 5.2.22.2 governs brake-lamp generation by regenerative deceleration (accessed 2026-12-26). | `REQ-REG-FUN-002` and `SWC-EN-REGEN-BLEND` explicitly close the loop on deceleration error; brake-lamp thresholds and hysteresis must be calibrated against the current UN R13-H text rather than assumed. |
| Functional safety scope and E/E malfunction | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) HARA allocates ASIL to safety goals derived from E/E malfunctioning behaviour, not to the ECU as a product (accessed 2026-12-26). | Catalogue `ASIL-D` is treated as the highest allocated safety-goal integrity on the zero-regime / stability path; thermal-runaway precursor handling remains anchored with `ECU-PT-BMS` and `ECU-EN-BTHERM`. |
| Security and software updates | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) TARA and UN R156 01 series (in force 2026-06-04) per [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) Sec. 2. | `REQ-REG-SEC-001..002` enforce SecOC freshness, `0x29` Authentication (distinct from `0x27` SecurityAccess) and A/B rollback; concrete key/counter allocation remains programme calibration. |

**Open calibration ledger:** (1) Joint OEM brake-supplier HARA and FFI for `ECU-EN-REGEN` / `ECU-CH-ESC` / `ECU-CH-EBCM`; (2) α blend schedule, low-speed fade and friction handover delay budget against UN R13-H 5.2.7 and 5.2.22.2; (3) BMS charge acceptance and cell-temperature derate maps; (4) E2E timeout and FTTI < 20 ms *(illustrative)* verification on HIL; (5) brake-lamp deceleration thresholds and hysteresis; (6) concrete DTC/DID/RID allocation to OEM diagnostic specification.

---

## References

- UN Regulation No. 13-H (02 series of amendments) — Uniform provisions concerning the approval of passenger cars with regard to braking, paras 5.2.6, 5.2.7, 5.2.18, 5.2.22.2: https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502 (accessed 2026-12-26)
- UNECE R13-H Amendment 5 — paragraph 5.2.18 amendments: https://unece.org/sites/default/files/2025-03/R013Hr4am5e.pdf ; Amendment 4 (brake lamp signal thresholds): https://unece.org/sites/default/files/2023-05/R013hr4am4e.pdf (accessed 2026-12-26)
- TRL PPR582 — Investigation into regenerative braking systems (Category A/B and ABS interaction): https://www.trl.co.uk/uploads/trl/documents/PPR582.pdf (accessed 2026-12-26)
- Chalmers — Blending regenerative and friction ABS braking of an electrified vehicle: https://odr.chalmers.se/server/api/core/bitstreams/7c015d06-9139-47d1-a877-01eda5b32b54/content (accessed 2026-12-26)
- ISO 26262-3:2018 (HARA and scope), ISO 26262-4:2018 (TSR), ISO 26262-5:2018 (hardware): https://www.iso.org/standard/68385.html ; https://www.iso.org/standard/68386.html ; https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- UN Regulation No. 10, 07 series — Electromagnetic compatibility: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- ISO 16750-2:2023 — Electrical loads; ISO 16750-4 — Climatic loads: https://www.iso.org/standard/76119.html ; https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- AUTOSAR R26-11 — Classic Platform Diagnostic Communication Manager: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)
