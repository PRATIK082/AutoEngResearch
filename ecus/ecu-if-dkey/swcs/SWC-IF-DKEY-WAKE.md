# SWC-IF-DKEY-WAKE

**Parent ECU:** `ECU-IF-DKEY`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-dkey.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-dkey.md).

### 5.4 `SWC-IF-DKEY-WAKE` — Low-Power Wake & Shed Retention

**Block architecture (Diagram D18).** Traces `REQ-IF-DKEY-F02`, `REQ-IF-DKEY-E03`, `REQ-IF-DKEY-S03`.

```mermaid
flowchart LR
  BLEW["BLE wake event"] --> WA["R_WakeArb"]
  NFCW["NFC low-battery reader"] --> NF["R_NfcFallback"]
  PWR["E2E power_mode and shed_level"] --> SA["R_StayAlive"]
  SA --> WA
  NF --> TOKEN["SWC-IF-DKEY-TOKEN backup path"]
  WA --> ENPWR["ECU-EN-PWR wake_req"]
  SA --> DEM["U2103 with power_mode snapshot"]
```

**Decision flowchart (Diagram D19).** Traces `REQ-IF-DKEY-E03`, `REQ-IF-DKEY-S03`.

```mermaid
flowchart TD
  EVT["Low-power wake or shed event"] --> SHED{"shed_level active"}
  SHED -- "Yes" --> RET["Retain key wake with cluster and eCall"]
  SHED -- "No" --> SRC{"BLE or NFC source"}
  SRC -- "NFC" --> NF["Direct-to-applet backup authentication"]
  SRC -- "BLE" --> BLE["Full CCC R3 handshake"]
  BLE --> TOKEN["SWC-IF-DKEY-TOKEN"]
  NF --> TOKEN
  RET --> DEM["U2103 if dip persistent"]
```

**Sequence diagram (Diagram D20).** Crank dip and NFC low-battery backup (traces `UC-IF-DKEY-04`, `UC-IF-DKEY-06`).

```mermaid
sequenceDiagram
  participant CDC as "ECU-IF-CDC"
  participant WAKE as "SWC-IF-DKEY-WAKE"
  participant ENPWR as "ECU-EN-PWR"
  participant TOKEN as "SWC-IF-DKEY-TOKEN"
  CDC->>WAKE: shed_level active during crank dip assumption
  WAKE->>ENPWR: Retain digital-key wake authority
  Note over WAKE,ENPWR: "RSE then amp then Wi-Fi shed first"
  CDC->>WAKE: Supply restored
  WAKE->>TOKEN: NFC low-battery backup authentication path ready
```

**State machine (Diagram D21).** Traces `REQ-IF-DKEY-E03`, `REQ-IF-DKEY-F02`.

```mermaid
stateDiagram-v2
  [*] --> SLEEP_KEEP
  SLEEP_KEEP --> BLE_WAKE: BLE wake event and supply nominal
  SLEEP_KEEP --> NFC_WAKE: NFC reader field detected
  BLE_WAKE --> ACTIVE: Handshake and ranging session
  NFC_WAKE --> ACTIVE: Direct-to-applet verification
  ACTIVE --> SLEEP_KEEP: Session closed
  ACTIVE --> WAKE_RETAIN: Crank dip or shed_level
  SLEEP_KEEP --> WAKE_RETAIN: Crank dip or shed_level
  WAKE_RETAIN --> SLEEP_KEEP: Supply restored
```

**Inputs / outputs.** `CH_BleWake`, `CH_NfcField`, `CH_VehState` (E2E), `CH_WakeReq` (out to `ECU-EN-PWR`), `CH_NfcVerdict` (out to `TOKEN`), `CH_DemEvent`. DTCs `U2103`, `B2410`, `U3000` *(illustrative)*; stay-alive < 0.05 W quiescent *(assumption)*; physical NFC tap remains available when UWB/BLE or handset battery is unavailable [R1].

---

## 6. End-to-End Timing and Safe-State Summary

Diagram D22 — authentication-to-token and shed-retention view (traces `REQ-IF-DKEY-P01`, `REQ-IF-DKEY-S01`, `REQ-IF-DKEY-E03`):

```mermaid
sequenceDiagram
  participant PHONE as "Handset secure element"
  participant CERT as "SWC-IF-DKEY-CERT"
  participant UWB as "SWC-IF-DKEY-UWB"
  participant TOKEN as "SWC-IF-DKEY-TOKEN"
  participant PEPS as "ECU-BD-PEPS"
  PHONE->>CERT: BLE authentication and certificate
  CERT->>UWB: Ranging key below 12 h lifetime illustrative max
  UWB->>PHONE: IEEE 802.15.4z HRP STS ranging
  UWB->>TOKEN: Distance-bound pass below 100 ms illustrative
  TOKEN->>PEPS: SecOC key_token below 50 ms illustrative
  Note over TOKEN,PEPS: "Any failed check holds fail-deny inhibit"
```

End-to-end authorisation budget *(illustrative pending OEM HARA and TARA)*: BLE authentication and certificate check <= 40 ms → UWB secure ranging and distance bound <= 60 ms → SecOC `key_token` issuance <= 50 ms, total < 150 ms; stay-alive wake <= 200 ms *(illustrative)*. The 12-hour ranging-key lifetime is a published CCC R3 design value [R2]; all timing values are engineering targets requiring OEM anchor-geometry and RF-coexistence calibration and remain open items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-DKEY` | Open gap / action |
|---|---|---|---|
| CCC Digital Key Release 3.0 combines BLE authentication, UWB secure ranging and mandatory NFC low-battery backup | CCC R3.0 announcement and whitepaper [R1][R2] | `CERT`, `UWB` and `WAKE` implement BLE auth, UWB ToF distance bounding and NFC direct-to-applet backup; distributed anchors match production TCU reality [R12] | Confirm anchor geometry, zone thresholds and NFC reader placement per variant |
| Ranging keys are derived from the authentication handshake, stored in a secure element and limited to 12 hours | CCC Digital Key whitepaper and Common Criteria protection profile [R2][R14] | `REQ-IF-DKEY-P03`, `CERT` and `HAZ-IF-DKEY-009` enforce the 12 h lifetime, revocation and secure-element storage | Complete secure-element lifecycle, revocation latency and key-destruction verification with `ECU-SY-PKI` |
| IEEE 802.15.4z HRP UWB with STS is the anti-relay ranging basis | CCC UWB spectrum position [R3] | `R_StsCheck` and `R_RangeBound` validate STS and distance bound against relay amplification | Complete relay/replay penetration campaign with calibrated attack bench |
| Safety (HARA) and security (TARA) objectives are distinct; catalogue ASIL-B is illustrative | ISO 26262-9:2018 [R7], ISO/SAE 21434:2021 [R4], D5 domain §7 item 2 | Drive-permission inhibit is separated from relay/replay/key-extraction TARA; neither substitutes for the other | Obtain OEM HARA sign-off on ASIL-B inhibit and FTTI, plus TARA risk ratings |
| ISO 21448:2022 SOTIF covers unintended inhibit from anchor occlusion or RF coexistence without internal fault | ISO 21448:2022 [R13] | `HAZ-IF-DKEY-009` documents unintended inhibit and NFC/physical-key recovery *(assumption)* | Complete SOTIF hazard analysis and RF-coexistence campaign |
| `0x27` and `0x29` are distinct UDS services in ISO 14229-1:2026 | ISO 14229-1:2026 §9.4 and §9.6 [R8] | `0x29` APCE/ACR preferred for calibration/coding authorization; `0x27` retained for legacy tools | Record UDS edition per ECU and tester in diagnostic specification |
| UN R10 07-series EMC and paragraph 3.1.8 RF statement directly govern UWB/BLE/NFC antenna design | UN R10 07 series [R9]; D5 web evidence §1.8 | `REQ-IF-DKEY-E01` and `REQ-IF-DKEY-I03` require 20 MHz–6 GHz immunity, no false grant under BCI and per-market RF statement | Confirm antenna placement, transmit power and RF statement per market |
| UN R155/R156 security and update obligations apply to digital-key firmware | UN R155 [2025/5] [R5], UN R156 01 series [R6] | HSM key storage, gPTP-stamped security events, authenticated coding, signed A/B staging and RXSWIN DID map to CSMS/SUMS | Confirm rollback timing, key lifecycle and privacy handling with CSMS |
| Power and timing figures are engineering placeholders | D5 web evidence §3 *(illustrative / assumption)* | 3–12 W peak TX, < 0.05 W stay-alive, < 100 ms ranging and < 150 ms total authorisation are not OEM published values | Measure on selected secure element, anchor set and RF front-end before series calibration |

---

## References

1. `[R1]` Car Connectivity Consortium — CCC Publishes Digital Key Release 3.0 (BLE authentication, UWB hands-free passive access and engine start, NFC low-battery backup, mobile device secure element) — https://carconnectivity.org/car-connectivity-consortium-publishes-digital-key-release-3-0-businesswire — accessed 2026-12-26.
2. `[R2]` CCC Digital Key Whitepaper Approved v2.1 (secure element applet, UWB time-of-flight secure ranging, ranging keys derived from authentication handshake with 12-hour lifetime) — https://carconnectivity.org/wp-content/uploads/2022/12/CCC_Digital_Key_Whitepaper_Approved_v2-1.pdf — accessed 2026-12-26.
3. `[R3]` CCC UWB Spectrum Regulatory Position (IEEE 802.15.4z HRP UWB secure ranging with STS, relay-attack resistance) — https://carconnectivity.org/wp-content/uploads/2022/12/UWB-Spectrum-Regulatory-Position.pdf — accessed 2026-12-26.
4. `[R4]` ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering (Clause 15 TARA, CSIA, incident response) — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
5. `[R5]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system (para 7.3.3, 7.3.7, Annex 5 Table B2 M11 key storage, M16 secure update) — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng/pdf — accessed 2026-12-26.
6. `[R6]` UN Regulation No. 156 (01 series, in force 2026-06-04) — Software update and software update management system (RXSWIN, integrity protection, rollback/safe state, para 7.2.1.2.2) — https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-156.en.pdf — accessed 2026-12-26.
7. `[R7]` ISO 26262-9:2018 — Road vehicles, Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9, 5.4.10, Clause 6 coexistence/FFI, Clause 7 dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
8. `[R8]` ISO 14229-1:2026 — Road vehicles, Unified diagnostic services (UDS), Part 1: Application layer (§9.4 SecurityAccess 0x27, §9.6 Authentication 0x29 with APCE and ACR) — https://www.iso.org/standard/87962.html · https://webstore.ansi.org/preview-pages/ISO/preview_ISO%2B14229-1-2026.pdf — accessed 2026-12-26.
9. `[R9]` UN Regulation No. 10, 07 series of amendments — Uniform provisions concerning the approval of vehicles with regard to electromagnetic compatibility (20 MHz–6 GHz immunity, para 3.1.8 RF statement) — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf — accessed 2026-12-26.
10. `[R10]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
11. `[R11]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
12. `[R12]` D5 web-evidenced reality cross-check (CCC R3 UWB + BLE + NFC, distributed UWB anchors, UN R10 07 series RF statement, TARA and SUMS mapping) — [../web-evidence/05-infotainment-connectivity-hmi.md](../web-evidence/05-infotainment-connectivity-hmi.md) — accessed 2026-12-26.
13. `[R13]` ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html — accessed 2026-12-26.
14. `[R14]` Common Criteria Protection Profile — Car Connectivity Consortium Digital Key (UWB Ranging Secret Key URSK 12 h revocation/destruction bound) — https://commoncriteriaportal.org/nfs/ccpfiles/files/ppfiles/pp0119V2b_pdf.pdf — accessed 2026-12-26.
15. `[R15]` AUTOSAR Foundation Release Overview R26-11 (published 2026-12-01, current standards baseline) — https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available · https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).
