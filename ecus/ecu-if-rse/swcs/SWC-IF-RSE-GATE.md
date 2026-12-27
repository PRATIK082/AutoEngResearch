# SWC-IF-RSE-GATE

**Parent ECU:** `ECU-IF-RSE`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-rse.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-rse.md).

### 5.4 `SWC-IF-RSE-GATE` — Guest Isolation, Authorisation & Variant Policy

**Block architecture (Diagram D18).** Traces `REQ-IF-RSE-S01`, `REQ-IF-RSE-SEC02`, `REQ-IF-RSE-V01`.

```mermaid
flowchart LR
  BR["ECU-IF-CDC unidirectional bridge"] --> EV["R_E2EVerify"]
  API["VSS VISS vehicle data request"] --> AL["R_ApiAllow deny by default"]
  CFG["Signed variant and coding manifest"] --> VG["R_VariantGate dual bank"]
  HYP["Hypervisor IOMPU and budget agent"] --> EV
  EV --> POL["Isolation policy"]
  AL --> POL
  VG --> POL
  POL --> GUARD["Allowlisted SOME/IP ports and GPU budget"]
  POL --> DEM["Dem and IdsM event to ECU-SY-SOC"]
```

**Decision flowchart (Diagram D19).** Traces `REQ-IF-RSE-SEC01`, `REQ-IF-RSE-V03`.

```mermaid
flowchart TD
  REQ["Guest resource or data request"] --> AUTH{"Role allowlist and MACsec ok"}
  AUTH -- "No" --> QUAR["Quarantine and IdsM security event"]
  AUTH -- "Yes" --> VAR{"Variant grants function"}
  VAR -- "No" --> DEALLOC["Deny and de-allocate GPU codec budget"]
  VAR -- "Yes" --> OTA{"A/B activation in PARK with no ASIL-B latch"}
  OTA -- "No" --> HOLD["Hold current slot and reject activation"]
  OTA -- "Yes" --> PASS["Permit service and budget"]
  QUAR --> DEM["gPTP stamped event to ECU-SY-SOC"]
  DEALLOC --> DEM
```

**Sequence diagram (Diagram D20).** Unauthorised cast and service-offer quarantine (traces `UC-IF-RSE-05`, `REQ-IF-RSE-SEC02`).

```mermaid
sequenceDiagram
  participant CAST as "Handheld cast client"
  participant GATE as "SWC-IF-RSE-GATE"
  participant FW as "ECU-NW-FW"
  participant SOC as "ECU-SY-SOC"
  CAST->>GATE: SOME/IP-SD offer for rear media
  GATE->>FW: Verify role allowlist and MACsec
  FW--xGATE: Offer not on allowlist
  GATE->>CAST: Deny service binding
  GATE->>SOC: gPTP stamped IdsM event
  Note over GATE,SOC: "Safety island partitions untouched"
```

**State machine (Diagram D21).** Traces `REQ-IF-RSE-V02`, `REQ-IF-RSE-V03`.

```mermaid
stateDiagram-v2
  [*] --> GATE_INIT
  GATE_INIT --> NOMINAL: Signed manifest verified
  NOMINAL --> BUDGET_CAP: GPU or codec overrun detected
  BUDGET_CAP --> NOMINAL: Load within budget
  NOMINAL --> QUARANTINE: Unauthorised API or IOMPU fault
  QUARANTINE --> NOMINAL: Guest reset and signed boot ok
  NOMINAL --> OTA_HOLD: Activation outside PARK or ASIL-B latched
  OTA_HOLD --> NOMINAL: Rollback verified
```

**Inputs / outputs and failure handling.** `CH_VehState` (E2E), `CH_ApiReq` (VSS/VISS), `CH_Coding` (authenticated `0x2E`), `CH_GuestCmd` (budget/quarantine), `CH_SecEvent` (to `ECU-SY-SOC`). Dual-bank variant coding and RXSWIN binding per UN R156 [R11]; `0x29` APCE/ACR preferred for coding writes while `0x27` seed-key remains supported for legacy tools [R9]. DTCs `U2101`, `B1342`, `U3000` *(illustrative)*.

### 5.5 Batch SWE.4 defensive C guard (MISRA C:2025 / CERT C intent)

For `SWC-IF-RSE-ZONE` (`R_FocusReq`): static allocation, bounded loops, dual-inverted enable storage, E2E state acceptance before any rear focus request, explicit return codes and Dem guard.

```c
/* MOD-IF-RSE-FOCUS - rear audio-zone focus guard, SWE.4 illustrative */
#include <stdint.h>
#include <stdbool.h>
#include <stddef.h>

typedef enum {
    RSE_FOCUS_OK = 0U,
    RSE_FOCUS_E2E_ERR = 1U,
    RSE_FOCUS_WARN_ACTIVE = 2U,
    RSE_FOCUS_MOTION_LOCK = 3U,
    RSE_FOCUS_SECURE_FAULT = 4U
} Rse_FocusResult;

static uint8_t g_rse_enable = 0x5AU;
static uint8_t g_rse_enable_inv = 0xA5U;
static uint8_t g_rse_last_counter = 0U;

static uint8_t Rse_Crc8_Safe(const uint8_t *data, uint8_t len)
{
    uint8_t crc = 0xFFU;
    uint8_t i;
    uint8_t bit;
    for (i = 0U; i < len; ++i) {          /* bounded loop */
        crc ^= data[i];
        for (bit = 0U; bit < 8U; ++bit) {
            crc = ((crc & 0x80U) != 0U) ? (uint8_t)((crc << 1) ^ 0x07U)
                                        : (uint8_t)(crc << 1);
        }
    }
    return crc;
}

Rse_FocusResult Rse_RequestFocus(const uint8_t *frame, uint8_t len,
                                 bool warning_overlay, uint16_t speed_kmh,
                                 bool *focus_allowed)
{
    uint8_t rx_counter;
    uint8_t rx_crc;
    Rse_FocusResult res = RSE_FOCUS_OK;

    if ((frame == NULL) || (len < 3U) || (focus_allowed == NULL)) {
        return RSE_FOCUS_SECURE_FAULT;
    }
    *focus_allowed = false;               /* deny by default */
    if ((g_rse_enable ^ g_rse_enable_inv) != 0xFFU) {
        return RSE_FOCUS_SECURE_FAULT;    /* dual-inverted storage check */
    }
    rx_counter = (uint8_t)(frame[len - 1U] & 0x0FU);
    rx_crc = frame[len - 2U];
    if (Rse_Crc8_Safe(frame, (uint8_t)(len - 2U)) != rx_crc) {
        return RSE_FOCUS_E2E_ERR;
    }
    if (rx_counter == g_rse_last_counter) {
        return RSE_FOCUS_E2E_ERR;         /* replay or frozen frame */
    }
    g_rse_last_counter = rx_counter;
    if (warning_overlay) {
        res = RSE_FOCUS_WARN_ACTIVE;
    } else if (speed_kmh > 0U) {          /* motion lockout threshold assumption */
        res = RSE_FOCUS_MOTION_LOCK;
    } else {
        *focus_allowed = true;
    }
    if (res != RSE_FOCUS_OK) {
        /* Dem_ReportErrorStatus(DEM_RSE_FOCUS_DENIED, DEM_EVENT_STATUS_FAILED); */
    }
    return res;
}
```

---

## 6. End-to-End Timing and Safe-State Summary

Diagram D22 — focus-contention and load-shed view (traces `REQ-IF-RSE-P01`, `REQ-IF-RSE-F02`, `REQ-IF-RSE-E03`):

```mermaid
sequenceDiagram
  participant CDC as "ECU-IF-CDC"
  participant ISL as "HPC-COCKPIT safety island"
  participant ZONE as "SWC-IF-RSE-ZONE"
  participant MEDIA as "SWC-IF-RSE-MEDIA"
  participant PANEL as "Rear panel"
  CDC->>ISL: Valid E2E mrm_state and veh_speed
  ISL->>ZONE: WARNING_OVERLAY with E2E CRC and counter
  ZONE->>MEDIA: Suspend rear media within 10 ms illustrative
  ZONE->>PANEL: Blank rear video and show neutral pattern
  Note over ISL,PANEL: "Driver tell-tales never routed through RSE guest"
  CDC->>ZONE: shed_level 1 crank dip
  ZONE->>MEDIA: Release GPU codec and A2B rear zone first
```

End-to-end focus-denial budget *(illustrative pending OEM HARA)*: E2E reception and verification <= 2 ms → motion/warning arbitration <= 2 ms → rear media suspension <= 4 ms → rear panel neutral pattern <= 2 ms, total < 10 ms; motion-lockout reaction <= 50 ms *(illustrative)*. ISO 15005 dialogue priorities [R5] and ISO 15008 legibility [R6] constrain any driver-visible confirmation; the < 10 ms value is an engineering target, not a normative HMI limit. All values remain open calibration items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-RSE` | Open gap / action |
|---|---|---|---|
| Rear QM entertainment on a mixed-criticality cockpit host needs FFI evidence, not hypervisor pre-certification alone | ISO 26262-9:2018 Clause 5.4.3, 5.4.10, Clause 6–7 [R8] | RSE is QM(B) contained behind ASIL-B(B) host barriers and the `ECU-IF-CDC` unidirectional bridge; no decomposition credit claimed for RSE | Complete dependent-failure analysis and IOMPU violation campaign before series sign-off |
| ISO 15005 dialogue principles and ISO 15008 legibility are standardised but not timing-normative | ISO 15005:2017 [R5], ISO 15008:2017 [R6] | Driver-visible RSE confirmations follow dialogue priority and legibility policies; <= 2 s single glance is NHTSA guideline context [R13], not an ISO 15005 numeric limit | Validate glance and legibility in vehicle; do not cite the 10 ms focus budget as normative |
| SOTIF covers intended-function distraction without internal fault | ISO 21448:2022 [R7]; ISO 15005 excludes TICS malfunctions [R5] | Zone-isolation malfunction and misleading status promotion are explicitly in scope of `HAZ-IF-RSE-009` | Complete SOTIF hazard analysis and driver-in-the-loop distraction campaign |
| A2B is a single-main daisy-chain, not a ring; bus latency is separate from DSP buffering | AD242x technical reference and A2B 1.0 solutions [R4] | Rear headphone zone uses A2B single-main daisy-chain TDMA with 16-bit SCF/SRF CRC and < 50 us bus transport at 48 kHz | Confirm node count (<= 10 discoverable subnodes on AD242x), cable length (<= 15 m per span) and segment-break reroute strategy |
| MACsec, per-SoftwareCluster UDS/SOVD and UCM rollback are real AP capabilities | AUTOSAR AP R24-11 Release Overview, Diagnostics, UCM [R1]–[R3] | `GATE` and `MEDIA` use allowlisted SOME/IP-SD, MACsec, DoIP/SOVD and signed A/B staging | Confirm stack vendor conformance to R24-11 and DoIP protocol version 4 |
| `0x27` and `0x29` are distinct UDS services in the current edition | ISO 14229-1:2026 §9.4 and §9.6 [R9] | `0x29` APCE/ACR is preferred for certificate-based coding authorization; `0x27` seed-key remains for legacy tools | Record UDS edition per ECU and tester in the diagnostic specification |
| UN R155/R156 security and update obligations apply to connected media guests | UN R155 [2025/5] [R10], UN R156 01 series [R11] | HSM key storage, gPTP-stamped IdsM events, RXSWIN DID and authenticated staging map to CSMS/SUMS controls | Confirm rollback timing, key lifecycle and privacy handling with CSMS |
| Power, thermal and timing figures are engineering placeholders | D5 web evidence §3 *(illustrative / assumption)* | 3–12 W incremental guest power, 105 degC junction limit, 10 ms focus denial and 50 ms frame-liveness timeout are not OEM published values | Measure on selected SoC, rear panel set and thermal solution before series calibration |

---

## References

1. `[R1]` AUTOSAR Adaptive Platform R24-11 — Release Overview (ara::com IEEE 1722 signal-service translation, transport-fault handling, MACsec, PHM, Platform Health Management) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf — accessed 2026-12-26.
2. `[R2]` AUTOSAR Adaptive Platform R24-11 — Specification of Diagnostics (UDS ISO 14229-1, DoIP ISO 13400-2, SOVD, SoftwareCluster diagnostic servers, authorization, SecurityEvents) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26.
3. `[R3]` AUTOSAR Adaptive Platform R24-11 — Specification of Update and Configuration Management (version reporting, resource check, validation, rollback) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
4. `[R4]` AD2426/AD2427/AD2428 A2B Transceiver Technical Reference and A2B 1.0 Solutions (50 Mbps, 48 kHz superframe 20.83 us, < 50 us deterministic transport, 16-bit SCF/SRF CRC, single-main daisy-chain, up to 50 W bus power) — https://www.analog.com/media/en/technical-documentation/user-guides/ad242x-trm.pdf · https://analog.com/en/solutions/a2b-audio-bus/a2b-audio-bus-solutions.html — accessed 2026-12-26.
5. `[R5]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
6. `[R6]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
7. `[R7]` ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html — accessed 2026-12-26.
8. `[R8]` ISO 26262-9:2018 — Road vehicles, Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9 decomposition schemas, Clause 5.4.10 independence, Clause 6 coexistence/FFI, Clause 7 dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
9. `[R9]` ISO 14229-1:2026 — Road vehicles, Unified diagnostic services (UDS), Part 1: Application layer (§9.4 SecurityAccess 0x27, §9.6 Authentication 0x29 with APCE and ACR) — https://www.iso.org/standard/87962.html · https://webstore.ansi.org/preview-pages/ISO/preview_ISO%2B14229-1-2026.pdf — accessed 2026-12-26.
10. `[R10]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system (para 7.3.3, 7.3.7, Annex 5 Table B2 M11/M16) — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng/pdf — accessed 2026-12-26.
11. `[R11]` UN Regulation No. 156 (01 series, in force 2026-06-04) — Software update and software update management system (RXSWIN, integrity protection, rollback/safe state) — https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-156.en.pdf — accessed 2026-12-26.
12. `[R12]` UN Regulation No. 10, 07 series of amendments — Uniform provisions concerning the approval of vehicles with regard to electromagnetic compatibility — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf — accessed 2026-12-26.
13. `[R13]` NHTSA — Visual-Manual NHTSA Driver Distraction Guidelines for In-Vehicle Electronic Devices (<= 2 s single glance, <= 12 s cumulative eyes-off-road guidance) — https://federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices — accessed 2026-12-26.
14. `[R14]` AUTOSAR Adaptive Platform R24-11 — Specification of Firewall, Specification of IdsM, Specification of Automotive API Gateway (VSS/VISS) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Firewall.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf — accessed 2026-12-26.
15. `[R15]` AUTOSAR Foundation Release Overview R26-11 (published 2026-12-01, current standards baseline) — https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available · https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).
