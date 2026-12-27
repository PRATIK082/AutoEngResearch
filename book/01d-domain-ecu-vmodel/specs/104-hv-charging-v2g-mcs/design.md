<!-- **Implements**: REQ-CHG-FUN-001, REQ-CHG-FUN-002, REQ-CHG-FUN-003, REQ-CHG-FUN-004, REQ-CHG-FUN-005, REQ-CHG-FUN-006, REQ-CHG-FUN-007, REQ-CHG-PER-001, REQ-CHG-PER-002, REQ-CHG-PER-003, REQ-CHG-PER-004, REQ-CHG-SAF-001, REQ-CHG-SAF-002, REQ-CHG-SAF-003, REQ-CHG-SAF-004, REQ-CHG-SAF-005, REQ-CHG-SAF-006, REQ-CHG-DIA-001, REQ-CHG-DIA-002, REQ-CHG-DIA-004, MOD-CHG-001, MOD-CHG-002, MOD-CHG-003, MOD-CHG-004, MOD-CHG-005, MOD-CHG-006, MOD-CHG-007, MOD-CHG-008, SWE4-CHG-001 -->

# Design: HV Conductive Charging, V2G / DER, MCS and WPT with FOD / LOD

**Status**: Approved  
**Branch**: `research/complete-ecu-vcycle-and-architecture` | **Date**: 2026-12-26 | **Spec**: [specification.md](./specification.md)  
**Plan**: [plan.md](./plan.md) · **Tasks**: [tasks.md](./tasks.md) · **Traceability**: [traceability-matrix.md](./traceability-matrix.md) · **Level chain**: [level-chain.md](./level-chain.md)  

---

## 1. SWE.2 Block Architecture

### Diagram 1 — Functional block architecture (`flowchart TD`)

```mermaid
flowchart TD
    SECC["Off-board SECC in EVSE TLS server"] -->|"V2GTP IPv6 TCP TLS 1.3"| EVCC["ECU-EN-ISO15118 EVCC on HPC-CENTRAL"]
    EVCC -->|"Signed schedule SOME IP MACsec"| BMS["ECU-PT-BMS Acceptance envelope"]
    CCM["ECU-EN-CCM CP PP lock HVIL"] -->|"E2E CAN FD cp_state pp_state"| OBC["ECU-EN-OBC PFC and AC_BPT stage"]
    CCM -->|"E2E CAN FD"| JB["ECU-PT-HV-JB Contactors precharge"]
    IMD["ECU-EN-IMD Isolation monitor"] -->|"Dual hardwired inhibit"| BMS
    IMD -->|"Dual hardwired inhibit"| SAFE["ECU-SY-SAFE Independent supervisor"]
    BMS -->|"E2E charge current limit"| OBC
    BMS -->|"E2E current ceiling"| MCS["ECU-EN-MCS Coupler thermal controller"]
    BMS -->|"E2E current ceiling"| V2L["ECU-EN-V2L Bidirectional inverter"]
    V2G["ECU-EN-V2G EPS and anti islanding"] -->|"Bounded P Q setpoints"| OBC
    V2G -->|"Hardwired AC disconnect"| SAFE
    MCS -->|"Contact tube cable derate"| JB
    WPTFOD["ECU-EN-WPTFOD MOD FOD LOD"] -->|"Dual inverted inverter inhibit"| WPT["ECU-EN-WPT Resonant stage"]
    WPTFOD -->|"Hardwired field decay inhibit"| SAFE
    SAFE -->|"Hardwired gate off and contactor cut"| JB
    SAFE -->|"Hardwired gate off"| OBC
    SAFE -->|"Hardwired gate off"| WPT
    PYRO["ECU-EN-PYRO Irreversible cell disconnect"] -->|"Independent trigger"| BMS
    EFUSE["ECU-EN-EFUSE Protected LV feeds"] -->|"I2t selective coordination"| CCM
    EFUSE -->|"Critical rail"| IMD
    EFUSE -->|"Critical rail"| WPTFOD
    JB -->|"Dual inverted feedback"| BMS
    JB -->|"Dual inverted feedback"| SAFE
    BMS --> DEM["ECU-SY-DEM Dem and FiM"]
    DEM --> DCM["ECU-SY-DCM UDS 0x29 and 0x27"]
    DCM --> HSM["ECU-SY-HSM PKI keys"]
    DCM --> DIAG["ECU-NW-DIAG DoIP router"]
    DEM --> EDR["ECU-SY-EDR Forensic latch"]
```

### Diagram 2 — Energy path and protection boundary (`flowchart LR`)

```mermaid
flowchart LR
    AC["AC grid or EVSE"] -->|"Mode 2 3 and AC DER"| PORT["Charge inlet and ECU-EN-CCM"]
    PORT --> OBC["ECU-EN-OBC PFC and bidirectional stage"]
    PORT --> MCSIN["IEC TS 63379 MCS inlet and cable"]
    MCSIN -->|"Contact tube and cable temp"| MCS["ECU-EN-MCS Thermal derate"]
    AC --> EPS["ECU-EN-V2G EPS sensing"]
    EPS -->|"Anti islanding and P Q"| OBC
    GA["Off-board WPT ground assembly"] -.->|"79 to 90 kHz magnetic link"| VA["ECU-EN-WPT vehicle assembly"]
    VA -->|"Rectified HV DC"| DCBUS["HV DC link and ECU-PT-HV-JB"]
    OBC --> DCBUS
    MCSIN --> DCBUS
    DCBUS --> BMS["ECU-PT-BMS Pack acceptance"]
    DCBUS --> IMD["ECU-EN-IMD Isolation"]
    BMS --> PYRO["ECU-EN-PYRO Irreversible cut"]
    WPTFOD["ECU-EN-WPTFOD MOD FOD LOD probe"] -->|"Inhibit lines"| VA
    SAFE["ECU-SY-SAFE Hardwired cut"] --> DCBUS
    SAFE --> VA
```

---

## 2. SWE.3 Multi-Party Enable Gate Decision

### Diagram 3 — Enable-gate decision flowchart (`flowchart TD`)

```mermaid
flowchart TD
    START["Charging session request"] --> EVCCCHK["EVCC TLS 1.3 mutual auth and EXI valid"]
    EVCCCHK -->|"no"| ABORT["SessionStop and Dem auth event"]
    EVCCCHK -->|"yes"| VAR["Variant and standard service enabled"]
    VAR -->|"no"| ABORT
    VAR -->|"yes"| PHYS["CP PP lock HVIL and IMD >= 100 ohm/V DC and 500 ohm/V AC"]
    PHYS -->|"no"| SAFESTOP["Gate off and contactors open"]
    PHYS -->|"yes"| PATH{"Path selected"}
    PATH -->|"AC or AC_BPT"| ACCEIL["min of EVCC schedule BMS and grid PQ envelope"]
    PATH -->|"DC or MCS"| DCCHECK["MCS temp channels coolant and thermal transport valid"]
    PATH -->|"WPT"| WPTCHECK["Alignment plus MOD clear plus LOD clear"]
    DCCHECK -->|"no"| SAFESTOP
    WPTCHECK -->|"no"| SAFESTOP
    DCCHECK -->|"yes"| DCCEIL["min of coupler thermal and BMS ceiling"]
    WPTCHECK -->|"yes"| WPTPWR["WPT1 3.7 or WPT2 7.7 or WPT3 11.1 kVA"]
    ACCEIL --> PRECHG["Precharge convergence and dual inverted feedback"]
    DCCEIL --> PRECHG
    WPTPWR --> PRECHG
    PRECHG -->|"ok"| ENABLE["Dual inverted enable asserted and energy transfer"]
    PRECHG -->|"fault"| SAFESTOP
    ENABLE -->|"any safety trip"| SAFESTOP
```

---

## 3. SWE.3 EVCC Session and Charging Abort Sequence

### Diagram 4 — Authenticated session and abort (`sequenceDiagram`)

```mermaid
sequenceDiagram
    participant SECC as "Off-board SECC"
    participant EVCC as "ECU-EN-ISO15118"
    participant CCM as "ECU-EN-CCM"
    participant BMS as "ECU-PT-BMS"
    participant IMD as "ECU-EN-IMD"
    participant OBC as "ECU-EN-OBC"
    participant JB as "ECU-PT-HV-JB"
    participant SAFE as "ECU-SY-SAFE"
    CCM->>EVCC: "cp_state pp_state lock_state hvil_state"
    SECC->>EVCC: "SupportedAppProtocolReq and TLS 1.3 handshake"
    EVCC->>SECC: "Mutual X.509 chain and certificate status"
    EVCC->>EVCC: "EXI decode and service namespace AC DC MCS WPT or AC DER"
    EVCC->>BMS: "Signed schedule limit via MACsec SOME IP"
    BMS->>IMD: "Request isolation precheck"
    IMD-->>BMS: "ohm_per_v >= 100 DC and >= 500 AC"
    BMS->>JB: "Precharge and contactor enable demand"
    JB-->>BMS: "Dual inverted contactor feedback and DC link convergence"
    BMS->>OBC: "E2E current ceiling enable"
    IMD->>SAFE: "Isolation drop below floor"
    SAFE->>OBC: "Hardwired gate driver disable"
    SAFE->>JB: "Hardwired emergency contactor cut"
    BMS->>EVCC: "Safety abort demand"
    EVCC->>SECC: "SessionStop with authenticated session ID"
    JB->>JB: "Active discharge and contactor status confirm"
```

---

## 4. SWE.3 MCS Thermal Coupler Sequence

### Diagram 5 — MCS derate and coolant-loss trip (`sequenceDiagram`)

```mermaid
sequenceDiagram
    participant EVCC as "ECU-EN-ISO15118"
    participant MCS as "ECU-EN-MCS"
    participant COUPL as "IEC TS 63379 inlet and cable"
    participant BMS as "ECU-PT-BMS"
    participant JB as "ECU-PT-HV-JB"
    participant SAFE as "ECU-SY-SAFE"
    EVCC->>MCS: "MCS service setpoint up to 3000 A class"
    COUPL->>MCS: "Contact tube temp A B cable temp coolant flow proximity lock"
    MCS->>MCS: "Dual channel plausibility and thermal derate table"
    MCS->>BMS: "THC_Thermal_Ceiling and coupler ready"
    BMS->>JB: "Contactor enable demand after precharge"
    COUPL->>MCS: "Coolant flow loss and contact tube rise"
    MCS->>MCS: "Channel disagreement forces zero ceiling"
    MCS->>JB: "Zero current demand and contactor open"
    MCS->>SAFE: "Hardwired MCS overtemperature trip"
    SAFE->>JB: "Independent cut and active discharge"
    MCS->>EVCC: "SessionStop MCS thermal fault"
    MCS->>MCS: "Latch Dem DTC-CHG-03 until service clear"
```

---

## 5. SWE.3 Charging Mode State Machine

### Diagram 6 — Conductive and MCS session states (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
    [*] --> UNPLUGGED
    UNPLUGGED --> DETECTED : "Proximity and CP state valid"
    DETECTED --> TLS_AUTH : "TLS 1.3 mutual X.509 and EXI valid"
    TLS_AUTH --> PRECHARGE : "Variant IMD HVIL and thermal precheck pass"
    TLS_AUTH --> ABORTED : "Certificate or OCSP failure"
    PRECHARGE --> TRANSFER : "DC link converged and dual feedback ok"
    PRECHARGE --> ABORTED : "Precharge timeout or contactor disagreement"
    TRANSFER --> DERATE : "Thermal grid or BMS ceiling reduced"
    DERATE --> TRANSFER : "Ceiling recovers with hysteresis"
    DERATE --> SAFE_STOP : "Floor violated or safety trip"
    TRANSFER --> SAFE_STOP : "CP drop IMD low MCS thermal or EU stop"
    SAFE_STOP --> LOCKOUT : "Dem and EDR forensic latch"
    LOCKOUT --> UNPLUGGED : "Authenticated service clear and standstill"
    DETECTED --> UNPLUGGED : "Unplug before auth"
    UNPLUGGED --> [*]
```

### Diagram 7 — V2G anti-islanding state machine (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
    [*] --> EXPORT_INHIBITED
    EXPORT_INHIBITED --> SYNC_CHECK : "AC DER service and grid-code profile valid"
    SYNC_CHECK --> EXPORTING : "EPS voltage frequency and phase synchronized"
    SYNC_CHECK --> EXPORT_INHIBITED : "Profile CRC fault or EPS absent"
    EXPORTING --> RIDE_THROUGH : "Category I II or III disturbance inside ride through"
    RIDE_THROUGH --> EXPORTING : "EPS restored inside window"
    RIDE_THROUGH --> GRID_TRIP : "Must trip threshold or island detected"
    EXPORTING --> GRID_TRIP : "Passive or active islanding channel trips"
    GRID_TRIP --> EXPORT_INHIBITED : "Cease energize within 2 s and latched reset"
    EXPORT_INHIBITED --> [*]
```

---

## 6. SWE.3 WPT FOD / LOD Trip and Field Decay Sequence

### Diagram 8 — Two-phase LOD validation sequence (`sequenceDiagram`)

```mermaid
sequenceDiagram
    participant FOD as "ECU-EN-WPTFOD"
    participant MODS as "MOD coil array and 13 object basis"
    participant LODS as "LOD sensor pod and field probe"
    participant WPT as "ECU-EN-WPT"
    participant SAFE as "ECU-SY-SAFE"
    participant EVCC as "ECU-EN-ISO15118"
    FOD->>MODS: "Continuous metal object scan before and during transfer"
    FOD->>LODS: "Continuous living object and residual field scan"
    MODS-->>FOD: "Object signature and temperature rise"
    FOD->>WPT: "Dual inverted inverter inhibit asserted"
    FOD->>SAFE: "Hardwired HV shutdown request"
    SAFE->>WPT: "Independent gate driver disable"
    LODS-->>FOD: "Field decay below certified EMF threshold"
    FOD->>EVCC: "WPT session stop and DTC-CHG-04"
    FOD->>FOD: "Restart blocked until decay and service clear"
```

---

## 7. SWE.3 Diagnostic Routing and `0x29` / `0x27` Coexistence

### Diagram 9 — UDS authentication and Dem / FiM path (`flowchart TD`)

```mermaid
flowchart TD
    TESTER["Workshop tester over DoIP or DoCAN"] --> GW["ECU-NW-DIAG gateway"]
    GW --> DCM["ECU-SY-DCM UDS dispatcher"]
    DCM --> SID{"Service ID"}
    SID -->|"0x19 0x22 0x3E read only"| ALLOW["Read only response and freeze frame"]
    SID -->|"0x2E 0x2F 0x31 privileged"| AUTH{"Authentication role"}
    AUTH -->|"0x29 PKI certificate preferred"| HSM["ECU-SY-HSM chain and OCSP verify"]
    AUTH -->|"0x27 SecurityAccess legacy"| SEED["Seed and key level verify"]
    HSM -->|"valid role"| EXEC["Privileged routine with standstill gate"]
    SEED -->|"valid level"| EXEC
    HSM -->|"invalid"| NRC["NRC 0x33 or configured generic auth NRC"]
    SEED -->|"invalid"| NRC
    EXEC --> DEM["ECU-SY-DEM DTC and DFC update"]
    DEM --> FIM["FiM inhibit charging enable entities"]
    DEM --> EDR["ECU-SY-EDR tamper evident forensic latch"]
```

### Diagram 10 — Working concept seven-step flow (`flowchart TD`)

```mermaid
flowchart TD
    S1["1 Mate inlet and sense CP PP lock HVIL"] --> S2["2 Authenticate EVCC TLS 1.3 and negotiate Amd 1 service"]
    S2 --> S3["3 Check IMD isolation BMS envelope and variant coding"]
    S3 --> S4["4 Run path specific MOD FOD LOD MCS thermal or V2G grid permit"]
    S4 --> S5["5 Enforce multi party minimum and precharge convergence"]
    S5 --> S6["6 Transfer with continuous independent supervision"]
    S6 --> S7["7 On fault assert hardwired cut abort session latch Dem and EDR"]
    S7 --> S1
```

---

## 8. SWE.3 Module Design Contracts

| Module ID | SWC and allocation | Responsibility and interface contract | Safety / ASIL *(illustrative)* |
|---|---|---|---|
| `MOD-CHG-001` | `SWC-CHG-EVCC-SESSION` · `ECU-EN-ISO15118` (AUTOSAR AP, `HPC-CENTRAL`) | TLS 1.3 mutual X.509, EXI/V2GTP, service namespace selection for `AC`, `AC_BPT`, `DC`, `DC_BPT`, `WPT`, `MCS`, `MCS_BPT`, `AC_DER_IEC`, `AC_DER_SAE`; outputs signed limit, session ID and `SessionStop`. No contactor write path. | SEC with ASIL-B interface |
| `MOD-CHG-002` | `SWC-CHG-CCM-PILOT` · `ECU-EN-CCM` (AUTOSAR CP, `ZCU-RR`) | CP PWM state/duty, PP coding, lock, inlet temperature, HVIL segment; publishes E2E P01 CAN FD status; local comparator drops CP enable on pilot loss. | ASIL-D |
| `MOD-CHG-003` | `SWC-CHG-BMS-LIM` · `ECU-PT-BMS` (AUTOSAR CP, `EDGE-LOCAL`) | Computes monotonic `min(signed_EVCC_limit, BMS_charge_acceptance, thermal_ceiling, grid_code_PQ_capability)`; commands precharge and contactor enable only when multi-party gate is true. | ASIL-D |
| `MOD-CHG-004` | `SWC-CHG-MCS-COUPL` · `ECU-EN-MCS` (AUTOSAR CP, `EDGE-LOCAL`) | Redundant contact-tube and cable thermal channels, coolant flow, proximity/lock, software-interpreted on-handle override; IEC TS 63379:2026 derate table; disagreement or open/short forces zero ceiling. | ASIL-D |
| `MOD-CHG-005` | `SWC-CHG-V2G-GRID` · `ECU-EN-V2G` (AUTOSAR CP, `EDGE-LOCAL`) | Local EPS voltage/frequency/phase acquisition, IEEE 1547-2018 category trip/ride-through and ROCOF >= 0.1 s, diverse passive + active anti-islanding, bounded P/Q setpoints, latched grid disconnect. | ASIL-D |
| `MOD-CHG-006` | `SWC-CHG-WPTFOD-MOD` and `SWC-CHG-WPTFOD-LOD` · `ECU-EN-WPTFOD` | MOD classification against 13-object reference basis, continuous LOD and residual-field decay probe, dual inverted hard-wired inverter inhibit, restart block until decay and service clear. | ASIL-D |
| `MOD-CHG-007` | `SWC-CHG-IMD-MON` and `SWC-CHG-PYRO-DIS` · `ECU-EN-IMD`, `ECU-EN-PYRO` | Dual isolation channels against 100 Ω/V DC / 500 Ω/V AC; two-channel BMS/IMD pyrotechnic trigger with separate supply and irreversible latch. | ASIL-D |
| `MOD-CHG-008` | `SWC-CHG-EFUSE-PROT` and `SWC-CHG-DIAG-AUTH` · `ECU-EN-EFUSE`, `ECU-SY-DCM` | I2t and selective coordination for charge-aux LV branches; UDS `0x29` PKI role / `0x27` legacy SecurityAccess, Dem DTC `DTC-CHG-01..06`, FiM inhibition and EDR latch. | ASIL-B / SEC with ASIL-D interface |

**Scheduling and resources *(illustrative)*:** G1 protection runnables execute in a 2 ms cyclic task with WCET <= 400 us; EVCC TLS/EXI runs in the isolated AP partition with no hard real-time authority; no dynamic allocation in ASIL-D path; E2E P01 or SecOC freshness on CAN FD, MACsec on SOME/IP.

---

## 9. SWE.4 Code-Level Guard Snippet (MISRA C / CERT C Oriented)

```c
#include <stdint.h>
#include "ChgTypes.h"
#include "E2E_P01.h"
#include "Dem.h"

#define CHG_ENABLE_A         (0xAAU)  /* illustrative dual-inverted encoding */
#define CHG_ENABLE_B         (0x55U)  /* illustrative dual-inverted encoding */
#define CHG_IMD_DC_OHM_PER_V (100U)   /* UN R100 Rev.3 5.1.3.1 / ISO 6469-3 6.3.2 */
#define CHG_IMD_AC_OHM_PER_V (500U)   /* UN R100 Rev.3 5.1.3.1 / ISO 6469-3 6.3.2 */
#define CHG_GUARD_TICKS      (10U)    /* illustrative >= 5 ms at 2 ms cycle */

/* SWE4-CHG-001: safety gate evaluated before any HV charge-enable output */
static uint8_t Chg_AllGatesConsistent(const ChgGateInputType *in)
{
    uint8_t ok = 0U;
    E2E_P01CheckStatusType e2e_status;

    if (in == NULL_PTR) {
        ok = 0U;
    } else {
        (void)E2E_P01Check(&in->e2e_cfg, &e2e_status, in->p01_data);
        if ((e2e_status.State == E2E_P01STATUS_OK) &&
            (in->imd_dc_ohm_per_v >= CHG_IMD_DC_OHM_PER_V) &&
            (in->imd_ac_ohm_per_v >= CHG_IMD_AC_OHM_PER_V) &&
            (in->hvil_closed == 1U) &&
            (in->cp_valid == 1U) &&
            (in->pp_valid == 1U) &&
            (in->lock_closed == 1U) &&
            (in->fod_lod_clear == 1U) &&
            (in->field_decay_ok == 1U) &&
            (in->grid_permit == 1U) &&
            (in->mcs_thermal_ok == 1U) &&
            (in->bms_envelope_valid == 1U) &&
            (in->evcc_tls13_auth == 1U) &&
            (in->guard_ticks >= CHG_GUARD_TICKS)) {
            ok = 1U;
        } else {
            (void)Dem_SetEventStatus(DEM_CHG_SAFETY_GATE, DEM_EVENT_STATUS_FAILED);
            ok = 0U;
        }
    }
    return ok;
}

void Chg_EnableGate_Guard(const ChgGateInputType *in,
                          uint16_t *enable_a,
                          uint16_t *enable_b)
{
    if ((enable_a == NULL_PTR) || (enable_b == NULL_PTR)) {
        return;
    }
    if (Chg_AllGatesConsistent(in) == 1U) {
        *enable_a = CHG_ENABLE_A;
        *enable_b = CHG_ENABLE_B;
    } else {
        *enable_a = 0U;
        *enable_b = 0U;
    }
}
```

---

## Reality Cross-Check

| Design claim | Primary evidence (accessed 2026-12-26) | Verdict and limitation |
|---|---|---|
| EVCC TLS 1.3, mutual X.509, EXI, Amd 1 MCS / AC DER service namespaces and 10BASE-T1S | ISO 15118-20:2022 [ISO](https://www.iso.org/standard/77845.html); Amd 1:2026 [ISO](https://www.iso.org/standard/87920.html) | Confirmed; `[V2G20-3009]`/`[3010]` prohibit ISO 15118-2 backward compatibility for MCS; per-variant service baseline is open |
| MCS coupler thermal sensing or thermal transport and <= 1,500 V DC / <= 3,000 A | IEC TS 63379:2026 [IEC](https://webstore.iec.ch/en/publication/67975) | Confirmed architecture and envelope; contact limits and derate curve require supplier PDS |
| WPT 79–90 kHz, WPT1–3, Z1–3, MOD/LOD two-phase validation and field decay | ISO 5474-4:2025 [ISO](https://www.iso.org/standard/81300.html); SAE J2954_202408 [SAE](https://www.sae.org/standards/content/j2954_202408); [FOD review](https://www.mdpi.com/2079-9292/9/5/805) | Confirmed; `C_CHG_FOD_FTTI_MS` is safety-case-derived, not 50 ms or 20 ms |
| V2G anti-islanding trip within 2 s with diverse detection and ride-through priority | IEEE 1547-2018 clauses 6.4, 6.5, 8.1.1 [IEEE](https://standards.ieee.org/standard/1547-2018.html); [NREL summary](https://docs.nlr.gov/docs/fy20osti/75184.pdf) | Confirmed; regional category and tables 11–19 are open calibration |
| Isolation floor 100 Ω/V DC / 500 Ω/V AC and de-energization envelope | UN R100 Rev.3 [UNECE](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf); ISO 6469-3:2021 [ISO](https://www.iso.org/standard/81746.html) | Normative; sensor placement and IMD measurement cadence *(assumption)* |
| UDS `0x29` PKI Authentication coexists with `0x27` SecurityAccess; Dem drives FiM | ISO 14229-1:2026; AUTOSAR CP R24-11 Dcm [SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf); Dem [SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) | Confirmed; `0x29` ACR challenge-response requires a custom callout; numeric DTC/DID/RID allocation is open |

## References

1. ISO 15118-20:2022 — https://www.iso.org/standard/77845.html ; Amd 1:2026 — https://www.iso.org/standard/87920.html — accessed 2026-12-26.
2. IEC TS 63379:2026 — https://webstore.iec.ch/en/publication/67975 ; preview https://assets.vde-verlag.de/iec-normen/preview-pdf/info_iects63379%7Bed1.0%7Den.pdf — accessed 2026-12-26.
3. SAE J2954_202408 — https://www.sae.org/standards/content/j2954_202408 ; ISO 5474-4:2025 — https://www.iso.org/standard/81300.html ; FOD review — https://www.mdpi.com/2079-9292/9/5/805 — accessed 2026-12-26.
4. IEEE Std 1547-2018 — https://standards.ieee.org/standard/1547-2018.html ; NREL clause summary — https://docs.nlr.gov/docs/fy20osti/75184.pdf — accessed 2026-12-26.
5. UN R100 Rev.3 — https://unece.org/sites/default/files/2024-01/R0100r3e.pdf ; ISO 6469-3:2021 — https://www.iso.org/standard/81746.html — accessed 2026-12-26.
6. UL 2202 Ed.3 — https://webstore.ansi.org/standards/ul/ul2202ed20222026 — accessed 2026-12-26.
7. ISO 14229-1:2026 and AUTOSAR CP R24-11 Dcm/Dem/FiM — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf ; https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf — accessed 2026-12-26.
8. IEC 61851-1:2017 — https://webstore.iec.ch/en/publication/33644 ; ISO 16750-2:2023 — https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf — accessed 2026-12-26.
