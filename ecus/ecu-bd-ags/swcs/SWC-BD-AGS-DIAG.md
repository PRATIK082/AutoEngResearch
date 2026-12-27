# SWC-BD-AGS-DIAG

**Parent ECU:** `ECU-BD-AGS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-ags.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-ags.md).

#### Diagram 17 — `SWC-BD-AGS-DIAG` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant TST as "Authorised tester over DoIP"
  participant DCM as "ECU-SY-DCM and SWC-BD-AGS-DIAG"
  participant ZCU as "ZCU-FL diagnostic gateway"
  participant NODE as "LIN smart shutter responder NAD"
  TST->>DCM: "0x29 Authentication APCE certificate"
  DCM-->>TST: "Positive response and session key"
  TST->>DCM: "0x31 RoutineControl fail-open travel and pinch learn"
  DCM->>DCM: "Check standstill hood closed and no crash veto"
  DCM->>ZCU: "UDSonLIN 0x3C routed to shutter NAD"
  ZCU->>NODE: "0x3C segmented request"
  NODE-->>ZCU: "0x3D travel current signature result"
  ZCU-->>DCM: "Routed response"
  DCM->>DCM: "Store pass fail and CRC in NvM"
  DCM-->>TST: "0x31 positive response"
```

### 6.5 SWE.4 code-level design guard (MISRA C:2025 / CERT C)

QM aero writes are strictly bounded and cannot address ASIL-B/D hood, crash or restraint ports; static allocation, bounded loops, dual-inverted enable and E2E/SecOC guard before any H-bridge enable are enforced *(illustrative pattern)*.

```c
/* SWE4-AGS-001: defensive fail-open shutter command guard, MISRA C:2025 / CERT C style */
typedef struct {
    uint16_t target_angle;
    uint8_t  counter;
    uint8_t  e2e_status;
    uint8_t  secoc_status;
    uint8_t  obstruction_latch;
} AgsCommandType;

static uint32_t g_ags_enable_primary;   /* 0xA55A5AA5U = commanded closure permitted */
static uint32_t g_ags_enable_inverse;   /* 0x5AA5A55AU = inverse of primary */

static boolean AGS_IsSafeEnable(void) {
    return ((g_ags_enable_primary == 0xA55A5AA5U) &&
            (g_ags_enable_inverse == 0x5AA5A55AU));
}

static Std_ReturnType AGS_ApplyCommand(const AgsCommandType *cmd,
                                       boolean crash_veto,
                                       boolean cooling_override) {
    Std_ReturnType ret = E_NOT_OK;
    uint16_t safe_angle = AGS_ANGLE_OPEN_DEFAULT;
    if (cmd == NULL_PTR) {
        Dem_ReportErrorStatus(AGS_DEM_NULL_CMD, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if ((FALSE == crash_veto) && (FALSE == cooling_override) &&
        (FALSE == cmd->obstruction_latch) && (E2E_OK == cmd->e2e_status) &&
        (SECOC_OK == cmd->secoc_status) && (TRUE == AGS_IsSafeEnable()) &&
        (cmd->target_angle <= AGS_ANGLE_MAX)) {
        safe_angle = cmd->target_angle;
    } else {
        Dem_ReportErrorStatus(AGS_DEM_VETO_OR_E2E, DEM_EVENT_STATUS_FAILED);
    }
    /* Bounded fixed-count loop over compiled aero channels; ASIL ports never referenced */
    for (uint8_t i = 0U; i < AGS_CHANNEL_COUNT; ++i) {
        (void)AGS_WriteChannelAngle(i, safe_angle);
    }
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated Failure Modes, DTC and UDS Matrix

All DTC hex codes, DID/RID numbers and thresholds are *(illustrative)*. DTC status bits, snapshot records and UDS negative responses follow [Ref 7]; UDSonLIN routing follows [Ref 13].

| DTC *(illustrative)* | Failure mode | Detection | Safe reaction | UDS evidence |
|---|---|---|---|---|
| `B2280-00` | Active aerodynamics aggregate failure | Aggregated QM fault | All channels spring-return OPEN | `0x19 0x02`, `0x22 0xF280` |
| `B2280-01` | Command E2E/SecOC or LIN response timeout | CRC, counter, Data-ID, MAC, 150 ms LIN / 300 ms CAN FD | Command OPEN, latch closure inhibit | `0x22 0xF281` last valid command |
| `B2280-02` | Shutter stall, obstruction or pinch detected | Current-signature threshold + position stall window *(illustrative)* | One reversal then OPEN, latch closure inhibit | `0x31 0x0402`, `0x22 0xF282` |
| `B2280-03` | Motor open/short or eFuse I2t overcurrent trip | H-bridge current sense + eFuse analog sense | De-energise affected channel only; OPEN | `0x22 0xF283` supply snapshot |
| `B2280-04` | Actuator driver overtemperature | NTC + thermal model | Derate then cut off at 110 degC *(illustrative)* | `0x22 0xF284` |
| `B2280-05` | Position sensor implausible or end-stop mismatch | Dual Hall/potentiometer cross-check | OPEN, closure inhibit | `0x31 0x0403`, `0x22 0xF282` |
| `B2280-06` | Spring fail-open self-test or travel time failure | EOL/power-down travel measurement >300 ms *(assumption)* | Force OPEN, service lockout | `0x31 0x0401` |
| `B2280-07` | Variant coding, calibration or RXSWIN CRC invalid | NVM CRC at boot and runtime | Default-to-OPEN coding | `0x27`/`0x29` gated `0x2E` |
| `B2280-08` | Supply undervoltage, crank shed or watchdog | Voltage monitor + WdgM | OPEN, ASIL hood/crash rails unaffected | `0x22 0xF283` |
| `B2280-09` | Discrete crash/pedestrian fail-open line fault | Hardwired line plausibility vs CAN FD confidence | LOCK OPEN, report to `ECU-CH-CRASH` | `0x19 0x0A`, `0x22 0xF285` |
| `U0140` | Lost communication with zone / powertrain master | Heartbeat timeout 300 ms *(illustrative)* | Hold OPEN then sleep | `0x19 0x0A` |

UDS services: `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27` SecurityAccess, `0x28`, `0x29` Authentication, `0x2E`, `0x31`, `0x3E`, `0x85` [Ref 7]. **`0x27` and `0x29` are distinct ISO 14229-1:2026 services**: `0x27` is seed-and-key SecurityAccess for legacy routine protection; `0x29` is certificate-based Authentication (APCE / ACR) preferred for PKI workshop and UN R156 SUMS workflows [Ref 7, Ref 11, Ref 12]. P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*. Gateway routing over DoIP and UDSonLIN `0x3C`/`0x3D` with classic checksum on diagnostic frames and N_As 1000 ms [Ref 13].

**Calibration ledger *(assumption / open OEM sign-off)*:** spring-return travel time and stall current threshold; obstruction current-signature window vs ice/snow/leaf/debris discrimination; cooling-margin guard bands and hysteresis per variant; closure angle vs vehicle-speed CO2 benefit map; UN R154 / UN R83 test-cycle correlation; UN R127 / GSR frontal pedestrian non-interference and active-hood deployment clearance; `ZCU-FL` FFI timing/power budget with ASIL-B/D partitions; eFuse I2t vs harness gauge; LIN NAD/LDF and UDSonLIN route map; production DTC/DID/RID numbers; per-approval RXSWIN register [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §6 item 19.

---

## Reality Cross-Check

- **Logical function plus persistent smart edge node (D4 `G-02`).** [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 19 records that D4 `G-02` confirms persistent smart edge ECUs alongside ZCUs and that none of the 29 `ECU-BD-*` IDs or D1 IDs owns active grille shutter, air-flap or aerodynamic drag actuation with its own LIN/CAN edge node and fail-open default. `ECU-BD-AGS` is therefore modelled as a `ZCU-FL` QM policy/controller plus a sealed LIN responder actuator with mechanical spring-return OPEN, not as a second body domain ECU [Ref 16].
- **Regulatory citation discrepancy in the discovery audit (open correction).** The audit row cites `EUR-Lex 2025/1871` as "UN R154 (light-vehicle emissions / energy efficiency)". Cross-checking the repository's 2026-12-26 evidence ledger shows `Commission Delegated Regulation (EU) 2025/1871` concerns eCall backup-power verification, whereas **UN R154 [2026/1130]** is the criteria-emissions, WLTP and OBD regulation and **UN R83** is the earlier emissions/OBD regulation [Ref 1, Ref 2, Ref 3, Ref 20]. This dossier cites the audit URL as discovery provenance but anchors normative OBD/emissions ownership to UN R154 [2026/1130] and UN R83; the main agent should correct the audit's citation in a separate pass (no edit made here, per file ownership).
- **Emissions and CO2 test basis vs OBD ownership (D1 `G-03`).** UN R154 [2026/1130] §5.10 / Annex C5 and UN R83 §4.10 require lifetime OBD with unencrypted in-use-performance data owned by the homologated emissions controller [Ref 1, Ref 2, Ref 3]. Shutter closure is motivated by CO2 and fuel-consumption test cycles, but `ECU-BD-AGS` supplies only raw position/thermal/obstruction evidence to `ECU-PT-ECM` / `PCM` and **never** asserts MIL, readiness or IUPR counters. Any claim of a specific WLTP CO2 gain is *(assumption)* pending vehicle-level wind-tunnel and type-approval correlation.
- **Pedestrian protection interaction.** Front-end active grille shutters sit in the pedestrian lower-leg and upper-leg impact zone; UN R127 pedestrian safety under EU General Safety Regulation (EU) 2019/2144 and market-specific active-hood deployment impose non-interference and hard-point constraints [Ref 17]. `ECU-BD-AGS` enforces E2E/SecOC plus discrete hardwired fail-open on `PedImpactConf` / `AgsCrashOpen` from `ECU-CH-CRASH` / `ECU-CH-PED-PROT`, and locks OPEN until authenticated service reset. **No numeric injury-criterion or head/legform test result is claimed**; the exact UN R127 edition, applied test zones, shutter position during type approval and active-hood clearance envelope remain an open OEM homologation item *(assumption)*.
- **QM with FFI, not a claimed safety goal.** Catalogue discovery gives no ASIL for `ECU-BD-AGS`; QM classification with an ASIL-B/D FFI interface toward `ZCU-FL` crash/hood partitions is *(assumption pending OEM HARA)*. ISO 26262-9:2018 Clause 5.4.9 / Table 1 dependent-failure analysis covers shared KL30, LIN, clock and front-fascia mounting; ISO 21448:2022 SOTIF is applied *(assumption)* to non-fault functional insufficiencies (icing, debris, towing, high ambient) that can lead to unintended closure or cooling-loss behaviour [Ref 8, Ref 9, Ref 10].
- **LIN/UDSonLIN diagnostics and update lifecycle.** LIN 2.2A / ISO 17987 enhanced checksum applies to application frames while `0x3C`/`0x3D` diagnostic frames always use classic checksum, with UDSonLIN N_As 1000 ms and the `ZCU-FL` LIN commander as diagnostic gateway [Ref 4, Ref 5, Ref 13]. `0x27` SecurityAccess and `0x29` Authentication are distinct per ISO 14229-1:2026; UN R156 01 series (in force 2026-06-04) requires per-approval RXSWIN protection and verified rollback [Ref 7, Ref 11, Ref 12].
- **Evidence retrieval and residual gaps.** Four `websearch` calls on 2026-12-26 returned HTTP 429 rate limiting; the `ctx_index` fallback was executed against the EUR-Lex and UNECE primary URLs (EUR-Lex client-rendered, UNECE PDF 403 via proxy), so external text could not be re-read live. Normative references below are the primary URLs already retrieved and verified in this repository's 2026-12-26 evidence corpus, plus the two URLs printed in [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 19. Open items: actuator torque/pinch calibration, thermal derate maps, aerodynamic/CO2 test correlation, UN R127 applicability, production DTC/DID/RID numbers, and `ZCU-FL` FFI timing/power evidence.

---

## References

1. UNECE / EUR-Lex. [UN Regulation No. 154 [2026/1130] — criteria emissions, WLTP and OBD, §5.10 and Annex C5](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202601130) and [UNECE R154r3am1E Annex C5](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) (accessed 2026-12-26).
2. EUR-Lex. [Regulation (EU) 2025/1871 — cited as UN R154 in missing-ecu-discovery.md §2 row 19 (discovery provenance only; see Reality Cross-Check)](https://eur-lex.europa.eu/eli/reg/2025/1871/oj) (accessed 2026-12-26).
3. UNECE. [UN Regulation No. 83 Revision 5 Amendment 17 — emissions and OBD, §4.10 and Annex 11 IUPR](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf) (accessed 2026-12-26).
4. LIN-CiA. [LIN Specification Package 2.2A](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [LIN standards overview](https://lin-cia.org/standards) (accessed 2026-12-26).
5. ISO. [ISO 17987-3:2025 — Road vehicles, Local Interconnect Network (LIN), Part 3: Protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
6. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf), [AUTOSAR_CP_SWS_E2ELibrary R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) and [AUTOSAR_FO_PRS_SecOcProtocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf) (accessed 2026-12-26).
7. ISO. [ISO 14229-1:2026 — Unified diagnostic services (UDS) application layer, `0x27` SecurityAccess vs `0x29` Authentication](https://www.iso.org/standard/87962.html) (accessed 2026-12-26).
8. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses, Clause 5.4.9 / Table 1 and dependent failure analysis](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) and [ISO 26262-6:2018 — software level](https://www.iso.org/standard/68388.html) (accessed 2026-12-26).
9. ISO. [AUTOSAR / ISO 26262 FFI background — mixed-criticality partitioning reference](https://iso26262.academy/features/concepts/hypervisors-mixed-criticality) (accessed 2026-12-26).
10. ISO. [ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF)](https://www.iso.org/standard/69706.html) (accessed 2026-12-26).
11. ISO/SAE. [ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering](https://www.iso.org/standard/70918.html) and EUR-Lex. [UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) (accessed 2026-12-26).
12. UNECE. [ECE/TRANS/WP.29/2025/142 — UN R156 01 series (SUMS, in force 2026-06-04)](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) (accessed 2026-12-26).
13. ISO. [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7 sample text (`0x3C`/`0x3D`, NAD, classic checksum)](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [UDSonLIN timing reference (N_As 1000 ms)](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
14. ISO. [ISO 16750-2:2023 — Road vehicles, environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
15. Low-Iq automotive electronics design references: [low quiescent-current design note SSZT115](https://www.ti.com/lit/ta/sszt115/sszt115.pdf) and [SLVAFN1 low-Iq sleep reference](https://www.ti.com/document-viewer/lit/html/SLVAFN1/GUID-5E54AC1F-2A51-466F-A622-F98558154571) (accessed 2026-12-26).
16. Discovery and D4 placement evidence: [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 19, §2.1 and §6 item 19, and [04-body-comfort-lighting.md](../domains/04-body-comfort-lighting.md) `G-02` (accessed 2026-12-26).
17. EUR-Lex. [Regulation (EU) 2019/2144 — General Safety Regulation (pedestrian safety / UN R127 framework)](https://eur-lex.europa.eu/eli/reg/2019/2144/oj) and UNECE. [Vehicle regulations portal (UN R127 pedestrian safety)](https://unece.org/transport/vehicle-regulations) (accessed 2026-12-26).
18. UNECE. [UN R10 07 series, R10r6am4e — EMC](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) (accessed 2026-12-26).
19. Automotive smart high-side switch public product documentation: [automotive eFuse with adjustable current trip and I2t wire protection](https://www.infineon.com/products/power/efuses/automotive/profet-wire-guard-12v-automotive) (accessed 2026-12-26).
20. EUR-Lex. [Commission Delegated Regulation (EU) 2025/1871 — eCall backup-power verification (cited to document the UN R154 mis-citation)](https://eur-lex.europa.eu/eli/reg_del/2025/1871/oj/eng) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) · [Wave B discovery audit](../audits/missing-ecu-discovery.md) · [sibling ECU-BD-AMB](./ecu-bd-amb.md) · [sibling ECU-CH-PED-PROT](./ecu-ch-ped-prot.md).

*End of dossier. Local tooling references (`spec-kit`, `spec-kit-v-model`, `validate-mermaid.mjs`, `check_repo.mjs`) are plain-code only; all relative links resolve within the published handbook.*
