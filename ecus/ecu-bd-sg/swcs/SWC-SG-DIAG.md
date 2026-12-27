# SWC-SG-DIAG

**Parent ECU:** `ECU-BD-SG`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-sg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-sg.md).

### 5.3 `SWC-SG-DIAG` — UDSonLIN Gateway, Calibration and Coding

**Responsibility.** Gateway UDS/UDSonLIN requests to tint and sensor responders, manage CRC-protected variant coding and tint calibration with `0x27`/`0x29` authentication gates, and store Dem snapshots [Ref 8, Ref 9].

**Implements**: `SWE1-SG-001`, `REQ-SG-DI-001`, `REQ-SG-CF-001`. **Status**: Approved.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  DCM["Dcm UDS L5 to L7"] --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> GW["UDSonLIN 0x3C and 0x3D gateway"]
  CFG["LDF NAD and tint calibration NVM"] --> GW
  GW --> LIN["LIN tint driver and sensor responders"]
  GW --> CAL["0x31 tint and offset calibration"]
  CAL --> NVM["Checksummed NVM result"]
  GW --> DEM["Dem and FiM"]
  SEC["Security event to ECU-SY-SEC"] --> DEM
```

Traces: `REQ-SG-DI-001`, `REQ-SG-DI-003`, `REQ-SG-SE-002`.

#### 5.3.2 Decision flowchart

```mermaid
flowchart TD
  START["50 ms diagnostic runnable"] --> CRC["LDF NAD and coding CRC valid"]
  CRC -->|"No"| SAFE["Fail-clear coding and Dem"]
  CRC -->|"Yes"| REQ["UDS request pending"]
  REQ -->|"No"| OUT["Publish DiagStatus"]
  REQ -->|"Yes"| GATE["Protected write or routine requires 0x27 or 0x29"]
  GATE -->|"Failed"| NEG["Negative response and security event"]
  GATE -->|"Passed"| SEG["Segment 0x3C and 0x3D to target NAD"]
  SEG --> RESP["Store checksummed calibration or DTC snapshot"]
  RESP --> OUT
  NEG --> OUT
  SAFE --> OUT
```

Traces: `REQ-SG-DI-001`, `REQ-SG-SE-002`, `REQ-SG-CF-002`.

#### 5.3.3 Interaction sequence (authenticated tint-curve calibration)

```mermaid
sequenceDiagram
  participant "Tester" as TST
  participant "Dcm on ZCU-FL" as DCM
  participant "SWC-SG-DIAG" as DIAG
  participant "Tint driver NAD" as DRV
  participant "Dem" as DEM
  TST->>DCM: "UDS 0x27 or 0x29 authentication"
  DCM-->>TST: "Positive response"
  TST->>DCM: "UDS 0x31 tint curve and switching-cycle health"
  DCM->>DIAG: "Gated routine request"
  DIAG->>DRV: "UDSonLIN 0x3C segmented request"
  DRV-->>DIAG: "UDSonLIN 0x3D segmented response"
  DIAG->>DEM: "Store calibration result and checksum in NVM"
  DIAG-->>DCM: "Routine positive response"
```

Traces: `REQ-SG-DI-002`, `REQ-SG-DI-003`, `REQ-SG-SE-002`.

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
  state "DIAG_IDLE" as IDLE
  state "AUTH_GATE" as AUTH
  state "GATEWAY_ACTIVE" as GW
  state "CAL_RUN" as CAL
  state "DIAG_SAFE" as SAFE
  [*] --> IDLE
  IDLE --> AUTH: "Protected diagnostic request"
  AUTH --> GW: "Authentication positive"
  AUTH --> SAFE: "Authentication failed, log event"
  GW --> CAL: "0x31 routine addressed"
  CAL --> IDLE: "Result checksummed in NVM"
  GW --> IDLE: "S3Server timeout"
  SAFE --> IDLE: "Fail-clear coding restored"
```

Traces: `REQ-SG-CF-001`, `REQ-SG-DI-003`, `REQ-SG-SE-003`.

#### 5.3.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `Dcm` requests, authentication status, LDF/NAD map, NVM coding and tint curves, LIN responder responses. |
| **Outputs** | UDSonLIN `0x3C` frames, routine results, checksummed NVM, `Dem` events, security events to `ECU-SY-SEC`. |
| **Scheduling** | 50 ms cyclic runnable in QM partition; UDS gateway in 10 ms diagnostic task; WCET <=30 % of period *(illustrative)* [Ref 1, Ref 8]. |
| **Calibration** | NAD map, P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)*, tint-curve checksum and fail-clear defaults [Ref 8]. |
| **Failure modes / DTC / UDS** | Coding CRC `B2218-08` *(illustrative)*; NAD collision `B2218-09` *(illustrative)*; LIN responder timeout `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, calibration via `0x31` [Ref 5, Ref 8]. |

---

### 5.4 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define SG_CLEAR_OK        UINT16_C(0xA55Cu)
#define SG_CLEAR_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  driver_fault;
} Sg_TintEnableType;

static Sg_TintEnableType g_sg_tint = {
    SG_CLEAR_OK, SG_CLEAR_INVERSE, 0u, 0u, 1u
};

uint8_t Sg_IsTintEnableValid(const Sg_TintEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == SG_CLEAR_OK) &&
        (p->inverse == SG_CLEAR_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->driver_fault == 0u)) {
        ret = 1u;
    }
    return ret;
}
/* On any invalid E2E/SecOC, sensor, insulation, thermal or driver fault:
   invalidate the tint enable word, discharge to clear (0 V),
   and call Dem_SetEventStatus. */
```

Traces: `REQ-SG-SF-002`, `REQ-SG-SF-003`, `REQ-SG-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| HV tint driver / insulation leakage | Current and insulation-resistance monitor | Fast discharge to clear (0 V) | `B2218-01`, `B2218-02` | `0x19`, `0x31` switching-cycle health | `REQ-SG-FN-003`, [Ref 2] |
| Ramp stall / cell over-temperature | Cell voltage vs charge budget, die temperature | Discharge to clear, automatic dimming off | `B2218-03`, `B2218-04` | `0x22` temperature DID | `REQ-SG-EN-003` |
| Forward ambient or rear glare sensor fault | Checksum/counter, range and RLS plausibility | Inhibit darker tint, hold conservative state or clear | `B2218-05`..`B2218-07` | `0x19` snapshot, `0x31` offset learn | `REQ-SG-FN-003` |
| Coding or LDF/NAD CRC invalid | Double-buffer CRC compare | Fail-clear coding, automatic dimming off | `B2218-08`, `B2218-09` | `0x31` restore calibration | `REQ-SG-CF-001` |
| LIN responder timeout | Commander schedule watchdog | Fail-clear, Dem event | `U0140` | `0x19`, UDSonLIN `0x3C`/`0x3D` | `REQ-SG-DI-001` |
| SecOC replay / MAC mismatch | Freshness counter + MAC verify at PduR | Reject PDU, clear tint, security event | `U0100` | `0x19`, `0x27` gate for writes | `REQ-SG-SE-001` |

---

## Reality Cross-Check

- **QM classification and visibility trade-off.** The catalogue assigns QM to `ECU-BD-SG` [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; no ASIL is claimed. Electrochromic dimming reduces discomfort glare but also reduces visual performance approximately linearly with log reflectivity, and discomfort glare is not fully predicted by eye-point illumination [Ref 6]. Therefore fail-clear and human-factors validation (ISO 15005 dialogue management where manual tint controls exist) are the appropriate controls, with ISO 21448:2022 SOTIF review for unintended darkening *(assumption)* [Ref 12, Ref 13].
- **Optical qualification is standards-based, not assumed.** ISO 11983:2025 defines laboratory test methods for regular luminous transmittance, switching time, haze, insulation resistance, humidity, low temperature, colour uniformity, switching cycles and radiation durability of electro-switchable glazing [Ref 2]; GB/T 46023.1-2025 (published 2025-08-01, effective 2026-02-01) covers organic electrochromic glazing for road vehicles [Ref 3]. No numeric switching-time or transmittance limit is claimed here without a project-specific cell datasheet; ramp rate and voltage limits are *(illustrative)*.
- **Electrochromic drive physics.** Electrochromic coating is clear at zero applied voltage and darkens with applied voltage; the large charge required for large-area cells drives the choice of a controlled capacitive-load amplifier and fast discharge path [Ref 4, Ref 5]. This is the reason fail-clear is an active discharge circuit rather than a passive digital disable.
- **AUTOSAR CP mechanism precision.** E2EXf is invoked by the RTE over a QM black channel and the SWC must evaluate the return code [Ref 1]; SecOC is at PduR with CSM and a Freshness Manager; Dcm is network-independent at OSI layers 5–7 [Ref 8]. `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026 [Ref 8].
- **Logical function vs persistent smart mirror (G-02, G-11).** Auto-dimming mirrors commonly persist as edge modules with local ambient/glare sensors and electrochromic drivers; ZCU failover cannot hot-swap the tint driver power stage without duplicated hardware [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-02, G-11.
- **Parked current (G-01) and electrical scope.** Superseded mA-class 01c targets are replaced by <100 µA per 12 V ECU *(sourced OEM target)* measured with LV 124 E-19 after 2 h soak, with periodic ambient sensing budgeted separately [Ref 11, G-01]. ISO 16750-2:2023 excludes EMC [Ref 10]; LV 124 Part I is not an EMC standard; CISPR 25, ISO 11452 and UN R10 apply separately. UN R156 01 series (in force 2026-06-04) governs signed A/B updates and anti-rollback [Ref 9].
- **Open calibration ledger.** OEM QM/HARA confirmation; glare-to-transmittance map, hysteresis and ramp rate; ISO 11983 switching-time and switching-cycle acceptance; insulation-resistance threshold and discharge time; µA sleep allocation and ambient wake duty [G-01]; LDF/NAD map [G-10]; production DID/RID/DTC numbers; 24 V supply-code qualification; HMI manual-override dialogue validation.

---

## References

1. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf), [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
2. ISO. [ISO 11983:2025 — Road vehicles, safety glazing materials — Test methods for electro-switchable glazing](https://www.iso.org/standard/83980.html) (accessed 2026-12-26).
3. GB/T 46023.1-2025. [Smart glazing used on road vehicles — Part 1: Organic electrochromic glazing (published 2025-08-01, effective 2026-02-01)](https://std.samr.gov.cn/gb/search/gbDetailed?id=3B46A026CBDF469CE06397BE0A0AEEB8) (accessed 2026-12-26).
4. Clemson University Vehicular Electronics Laboratory. [Auto-Dimming Mirrors — ambient light and rear-facing glare sensor architecture](https://cecas.clemson.edu/cvel/auto/systems/auto-dimming-mirror.html) (accessed 2026-12-26).
5. SAE. [Technical Paper 910822 — Rearward Vision, Driver Confidence, and Discomfort Glare Using an Electrochromic Rearview Mirror (DOI 10.4271/910822)](https://legacy.sae.org/publications/technical-papers/content/910822/) (accessed 2026-12-26).
6. SAE. [Technical Paper 910822 — visual performance vs reflectivity and discomfort glare findings](https://legacy.sae.org/publications/technical-papers/content/910822/) (accessed 2026-12-26).
7. LIN-CiA. [LIN 2.2A specification](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf); ISO. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
8. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html), [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) and [ISO 14229-7 sample (0x3C/0x3D, NAD)](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) (accessed 2026-12-26).
9. UNECE. [UN Regulation No. 156, 01 series (software updates and SUMS, in force 2026-06-04)](https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system) and [UN R155 cybersecurity](https://unece.org/vehicles-standards/un-regulation-no-155-cybersecurity-and-cybersecurity-management-system) (accessed 2026-12-26).
10. ISO. [ISO 16750-2:2023 — environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
11. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t — Part I: Electrical requirements and tests (E-01..E-23)](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) and [low quiescent-current automotive design note SSZT115 (<100 µA per 12 V ECU target)](https://www.ti.com/lit/ta/sszt115/sszt115.pdf) (accessed 2026-12-26).
12. ISO. [ISO 15005:2017 — Road vehicles, ergonomic aspects of transportation and control systems — Dialogue management principles](https://www.iso.org/standard/69238.html) (accessed 2026-12-26).
13. ISO. [ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF)](https://www.iso.org/standard/77490.html) (accessed 2026-12-26).
14. ISO. [ISO 26262 road vehicles — functional safety series](https://www.iso.org/publication/PUB200262.html) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md).
