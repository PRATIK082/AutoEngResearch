# SWC-IF-CDC-VSTATE

**Parent ECU:** `ECU-IF-CDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-cdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-cdc.md).

### 5.5 Batch SWE.4 defensive C guard (`SWC-IF-CDC-VSTATE`)

MISRA C:2025 / CERT C intent: static allocation, bounded loops, dual-inverted enable storage, E2E CRC/counter/deadline guard before any publication or direct panel activation, explicit return codes and Dem guard.

```c
/* MOD-IF-CDC-VSTATE - defensive vehicle-state acceptance, SWE.4 illustrative */
#include <stdint.h>
#include <stdbool.h>
#include <stddef.h>

typedef enum {
    CDC_VSTATE_OK = 0U,
    CDC_VSTATE_CRC_ERR = 1U,
    CDC_VSTATE_COUNTER_ERR = 2U,
    CDC_VSTATE_TIMEOUT = 3U,
    CDC_VSTATE_SECURE_FAULT = 4U
} Cdc_VstateResult;

static uint8_t g_cdc_enable = 0x5AU;
static uint8_t g_cdc_enable_inv = 0xA5U;
static uint8_t g_last_valid_telltale = 0U;
static uint8_t g_last_counter = 0U;
static uint16_t g_timeout_ticks = 0U;

static uint8_t Cdc_Crc8_Safe(const uint8_t *data, uint8_t len)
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

Cdc_VstateResult Cdc_Vstate_Accept(const uint8_t *frame, uint8_t len,
                                   uint16_t tick_delta, uint8_t *telltale_out)
{
    uint8_t rx_counter;
    uint8_t rx_crc;
    Cdc_VstateResult res = CDC_VSTATE_OK;

    if ((frame == NULL) || (len < 2U) || (telltale_out == NULL)) {
        return CDC_VSTATE_SECURE_FAULT;
    }
    if ((g_cdc_enable ^ g_cdc_enable_inv) != 0xFFU) {
        return CDC_VSTATE_SECURE_FAULT;   /* dual-inverted storage check */
    }
    rx_counter = (uint8_t)(frame[len - 1U] & 0x0FU);
    rx_crc = frame[len - 2U];
    if (Cdc_Crc8_Safe(frame, (uint8_t)(len - 2U)) != rx_crc) {
        res = CDC_VSTATE_CRC_ERR;
    } else if (tick_delta > 20U) {        /* illustrative 10 ms ticks */
        res = CDC_VSTATE_TIMEOUT;
    } else if (rx_counter == g_last_counter) {
        res = CDC_VSTATE_COUNTER_ERR;
    } else {
        g_last_counter = rx_counter;
        g_last_valid_telltale = frame[0];
        *telltale_out = frame[0];
    }
    if (res != CDC_VSTATE_OK) {
        *telltale_out = g_last_valid_telltale; /* hold last safe state */
        /* Dem_ReportErrorStatus(DEM_CDC_VSTATE_LOST, DEM_EVENT_STATUS_FAILED); */
    } else {
        g_timeout_ticks = 0U;
    }
    return res;
}
```

---

## 6. End-to-End Timing and Safe-State Summary

Diagram D22 — boot-order and warning timing view (traces `REQ-IF-CDC-P01`, `REQ-IF-CDC-P02`, `REQ-IF-CDC-S03`):

```mermaid
sequenceDiagram
  participant PWR as "ECU-EN-PWR"
  participant ISL as "Safety island BOOTORCH and VSTATE"
  participant QM as "QM guest"
  participant PANEL as "Cluster and centre panel"
  PWR->>ISL: KL30 wake and independent supply stabilised
  ISL->>PANEL: Direct fail-safe tell-tale surface ready first
  ISL->>QM: Release verified guest boot
  QM->>ISL: Compositor handshake and frame_live established
  Note over ISL,QM: "QM welcome surface only after safety surface confirmed"
  ISL->>QM: Valid E2E warning packet arrives
  QM->>PANEL: Composite warning surface within 20 ms illustrative
  Note over ISL,PANEL: "On frame ack miss ISL bypasses QM and drives direct panel pattern"
```

End-to-end FTTI budget *(illustrative pending OEM HARA)*: E2E reception and verification <= 2 ms → warning arbitration <= 2 ms → compositor or direct panel presentation <= 10 ms → acoustic chime request <= 5 ms, total < 20 ms; cluster speed update < 16 ms *(industry benchmark, secondary)*; touch-to-photon <= 50 ms under concurrent media and navigation load *(illustrative)*. ISO 15005 [R6] and ISO 15008 [R7] govern dialogue priority and visual legibility but are not timing-normative for FTTI. All values remain open calibration items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-CDC` | Open gap / action |
|---|---|---|---|
| Mixed-criticality cockpit needs FFI evidence, not only hypervisor pre-certification | ISO 26262-9:2018 Clause 5.4.3, 5.4.10, Clause 6–7 [R5]; D5 web evidence §1 [R12] | ASIL-B(B) + QM(B) decomposition is permitted only with dependent-failure analysis and independence evidence; arbitration switching retains ASIL-B(B) | Complete DFA and IOMPU violation campaign before claiming decomposition benefit |
| Boot-order and first-frame numbers are public platform examples, not OEM contracts | D5 web evidence §3 [R12] | < 1 s cluster gauge target and 1 560 ms measured first-frame demo inform `PERF-IF-004`, but <= 20 ms warning onset is an engineering target *(illustrative)* | Measure on selected SoC, panel set and signed-boot stack; derive FTTI from OEM HARA |
| Driver dialogue and visual presentation are standardised but not timing-normative | ISO 15005:2017 [R6], ISO 15008:2017 [R7] | Dialogue priority, contrast, character dimensions and image instability are addressed in consumer surfaces; 20 ms is not a normative HMI limit | Validate glance and legibility in vehicle with ISO 15008 procedures |
| AP R24-11 features used by the CDC are real standard concepts | AUTOSAR AP R24-11 Release Overview, Diagnostics, UCM [R1]–[R3] | MACsec, IEEE 1722 translation, PHM, per-SoftwareCluster UDS/SOVD and UCM rollback match [R1]–[R3] | Confirm stack vendor conformance to R24-11 and DoIP amendment 2023 protocol version 4 |
| Secure update, RXSWIN readability and logging are type-approval obligations | UN R155 [2025/5] [R9], UN R156 01 series [R10] | HSM key storage, authenticated A/B staging, RXSWIN DID and gPTP-stamped security events map to CSMS/SUMS | Confirm rollback timing and security-event privacy handling with CSMS |
| Canonical ID replaced legacy alias | Master catalogue §6 and legacy `ecus/cockpit-domain-controller` package | `ECU-IF-CDC` is authoritative; `ECU-IVI-CDC` is recorded only as a historical alias to avoid duplicate identities | Reconcile legacy diagram labels and catalogue tags during integration |
| Power and thermal numbers are not published by OEMs | D5 web evidence §3 *(illustrative / assumption)* | 25–60 W active, < 0.5 W sleep, 105 degC junction and 2.8 V / 15 ms cold crank are engineering placeholders | Measure on selected SoC, panel set and thermal solution before series calibration |

---

## References

1. `[R1]` AUTOSAR Adaptive Platform R24-11 — Release Overview (ara::com MACsec, IEEE 1722 signal-service translation, transport-fault handling, PHM, Deterministic TSN) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf — accessed 2026-12-26.
2. `[R2]` AUTOSAR Adaptive Platform R24-11 — Specification of Diagnostics (UDS ISO 14229-1, DoIP ISO 13400-2, SOVD, SoftwareCluster diagnostic servers, authorization, SecurityEvents) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26.
3. `[R3]` AUTOSAR Adaptive Platform R24-11 — Specification of Update and Configuration Management (version reporting, resource check, validation, rollback) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
4. `[R4]` AUTOSAR Adaptive Platform R24-11 — Specification of Firewall, Specification of IdsM, Specification of Automotive API Gateway (VSS/VISS) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Firewall.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf — accessed 2026-12-26.
5. `[R5]` ISO 26262-9:2018 — Road vehicles, Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9 decomposition schemas, Clause 5.4.10 independence, Clause 6 coexistence/FFI, Clause 7 dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
6. `[R6]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
7. `[R7]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
8. `[R8]` ISO 14229-1:2026 — Road vehicles, Unified diagnostic services (UDS), Part 1: Application layer (§9.4 SecurityAccess 0x27, §9.6 Authentication 0x29 with APCE and ACR) — https://www.iso.org/standard/87962.html · https://webstore.ansi.org/preview-pages/ISO/preview_ISO%2B14229-1-2026.pdf — accessed 2026-12-26.
9. `[R9]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system (para 7.3.3, 7.3.7, Annex 5 Table B2 M11/M16) — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng/pdf — accessed 2026-12-26.
10. `[R10]` UN Regulation No. 156 (01 series, in force 2026-06-04) — Software update and software update management system (RXSWIN, integrity protection, rollback/safe state, para 7.2.1.2.2) — https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-156.en.pdf — accessed 2026-12-26.
11. `[R11]` UN Regulation No. 10, 07 series of amendments — Uniform provisions concerning the approval of vehicles with regard to electromagnetic compatibility — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf — accessed 2026-12-26.
12. `[R12]` D5 web-evidenced reality cross-check (mixed-criticality hypervisor FFI, ASIL-B tell-tale / ASIL-A chime public platform examples, < 1 s cluster target and 1 560 ms measured first frame, GMSL2 3/6 Gbps, cold crank 2.8 V / 15 ms) — [../web-evidence/05-infotainment-connectivity-hmi.md](../web-evidence/05-infotainment-connectivity-hmi.md) — accessed 2026-12-26.
13. `[R13]` AD2426/AD2427/AD2428 A2B Transceiver Technical Reference (single-main daisy-chain, 50 Mbps, 48 kHz superframe 20.83 us, < 50 us transport, 16-bit SCF/SRF CRC) — https://www.analog.com/media/en/technical-documentation/user-guides/ad242x-trm.pdf — accessed 2026-12-26.
14. `[R14]` AUTOSAR Foundation Release Overview R26-11 (published 2026-12-01, current standards baseline) — https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available · https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Legacy cockpit domain controller package](../../../ecus/cockpit-domain-controller/README.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).
