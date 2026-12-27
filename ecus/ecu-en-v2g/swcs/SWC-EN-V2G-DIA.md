# SWC-EN-V2G-DIA

**Parent ECU:** `ECU-EN-V2G`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-v2g.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-v2g.md).

### 6.4 `SWC-EN-V2G-DIA` — UDS / Dem, SecOC, Authenticated Calibration and OTA RXSWIN Supervisor

**ID:** `SWC-EN-V2G-DIA` · **Partition:** AUTOSAR CP QM / ASIL-B *(illustrative)* diagnostic and security partition, separated from G1 trip path · **Responsibility:** manage Dem event reporting and freeze frames, UDS `0x19`/`0x22`/`0x2E`/`0x31` services with `0x29` Authentication primary and `0x27` SecurityAccess legacy fallback, SecOC freshness handling, authenticated grid-code calibration storage, and A/B OTA RXSWIN consistency under UN R156 01 series. Implements `REQ-V2G-DIA-001..003`, `REQ-V2G-SEC-003`, `REQ-V2G-CFG-002..003`, `REQ-V2G-ENV-001..003` environmental monitor reporting.

**Diagram 15 — Block architecture (SWE.2):**

```mermaid
flowchart LR
    subgraph BUS["Diagnostic And Update Plane"]
        TESTER["DoIP And DoCAN Tester"]
        OTA["ECU-SY-UCM OTA Stager"]
        HSM["ECU-SY-HSM"]
    end
    subgraph SWC["SWC-EN-V2G-DIA"]
        DCM["UDS Dcm And Session Gate"]
        AUTH["0x29 APCE ACR And 0x27 Fallback"]
        DEMM["Dem Event And Freeze Frame"]
        SECOC["SecOC Freshness And E2E Monitor"]
        CFGSTORE["Authenticated Grid Profile NvM"]
        RXSWIN["RXSWIN And A B Slot Check"]
    end
    TESTER --> DCM
    OTA --> RXSWIN
    DCM --> AUTH
    HSM -.->|"key handles and certificates"| AUTH
    AUTH --> DCM
    DCM --> DEMM
    DCM --> CFGSTORE
    DCM --> RXSWIN
    SECOC --> DEMM
    CFGSTORE -->|"CRC and version status"| GRID["SWC-EN-V2G-GRID"]
    RXSWIN -->|"update_in_progress export inhibit"| ISL["SWC-EN-V2G-ISLAND"]
    DEMM --> TESTER
```

**Diagram 16 — Decision flowchart with explicit fail-safe branch (SWE.3):**

```mermaid
flowchart TD
    A["Receive diagnostic or calibration request"] --> B{"Diagnostic session allowed in PARK and IG_OFF?"}
    B -->|"no"| DENY["Reject request and keep export safety path untouched"]
    B -->|"yes"| C{"0x29 Authentication or variant allowed 0x27 fallback passed?"}
    C -->|"no"| DENY
    C -->|"yes"| D{"Requested DID RID authorised for this privilege level?"}
    D -->|"no"| DENY
    D -->|"yes"| E{"Grid calibration signature CRC and version valid?"}
    E -->|"no"| FS["Fail safe: reject calibration and inhibit export enable"]
    E -->|"yes"| F{"RXSWIN assigned and A B slot verified?"}
    F -->|"no"| FS
    F -->|"yes"| OK["Commit authenticated item and log Dem event"]
    DENY --> DEM["Dem security event"]
    FS --> DEM
```

**Diagram 17 — Interaction sequence for `0x29` versus `0x27` and OTA rollback (SWE.2 / SWE.3):**

```mermaid
sequenceDiagram
    participant TESTER as "Diagnostic Tester"
    participant DCM as "UDS Dcm"
    participant AUTH as "Authentication Gate"
    participant HSM as "ECU-SY-HSM"
    participant NVM as "Grid Profile NvM"
    participant OTA as "ECU-SY-UCM"
    TESTER->>DCM: "DiagnosticSessionControl extended"
    DCM->>AUTH: "Request privilege elevation"
    alt "0x29 Authentication supported"
        AUTH->>HSM: "APCE certificate exchange and ACR challenge"
        HSM-->>AUTH: "Verified identity and optional session key"
        AUTH->>DCM: "Elevated privilege granted"
    else "legacy variant 0x27 SecurityAccess fallback"
        AUTH->>HSM: "TRNG seed and HMAC keyed response check"
        HSM-->>AUTH: "Seed key verification result"
        AUTH->>DCM: "Restricted legacy privilege granted"
    end
    TESTER->>DCM: "0x2E write regional grid profile"
    DCM->>NVM: "Verify signature CRC and monotonic version"
    NVM-->>DCM: "Commit status"
    OTA->>DCM: "A B activation and RXSWIN check"
    alt "boot verification failed"
        OTA->>NVM: "Rollback last verified slot and preserve RXSWIN"
        DCM->>DCM: "Inhibit AC export until verified"
    end
```

**UDS `0x27` vs `0x29` policy:** `0x29` Authentication (APCE / ACR, mutual authentication and optional session-key derivation for `0x84`) is the primary privilege mechanism for DoIP and OTA programming paths under [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); `0x27` SecurityAccess (OEM seed/key) remains valid in that edition and is retained only as a per-variant legacy workshop fallback with TRNG seed, HMAC-SHA256 key derivation *(assumption)* and NvM lockout counter. A pure `0x29` mandate breaks legacy tooling; the coexistence policy is a calibration item (cf. D8 gap `G-D8-01`).

---

## 7. Consolidated Failure-Mode, DTC / UDS and Safe-State Map

All hex DTC, DID and RID codes below are *(illustrative)* ECU-specific allocations; the UDS service numbers `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` follow [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (accessed 2026-12-26). `0x27` SecurityAccess and `0x29` Authentication are **distinct services** and shall never be conflated in diagnostic specifications.

| DTC *(illustrative)* | Owner SWC | Failure mode | Detection / safe reaction | UDS service / DID or RID *(illustrative)* |
|---|---|---|---|---|
| `U5101` | `GRID` | EPS ADC plausibility or saturation | Zero export, trip latch, `0x19` freeze frame | `0x19`, DID `0xF5A1` |
| `U5102` | `GRID` | EPS outside certified ride-through window | Disconnect within grid-code trip time *(assumption)*, latch | `0x19`, DID `0xF5A2` |
| `U5103` | `GRID` | BMS or thermal E2E limit loss | Ramp P to zero within *(illustrative)* 20 ms | `0x19`, `0x22` |
| `U5201` | `ISLAND` | Passive + active islanding confirmed | Dual-inverted enable clear, contactor open, hard-wired `ECU-SY-SAFE` shutdown | `0x19` with EPS voltage/frequency freeze frame |
| `U5202` | `ISLAND` | Independent comparator over/under-V or over/under-F trip | Hardware latch opens grid contactor independently of software | `0x31` comparator self-test |
| `U5203` | `ISLAND` | Dual-inverted enable mismatch or watchdog expiry | Permanent latch until authorised service reset | `0x19`, `0x31` inhibit self-test |
| `U5204` | `ISLAND` | Reverse-power interlock violation during charge | Export inhibited, gate-off request to `ECU-EN-V2L` | `0x19`, `0x22` |
| `U5301` | `DER` | Utility settings signature invalid or version downgrade | Reject profile, retain last verified region set | `0x19`, `0x2E`, DID `0xF5A3` |
| `U5302` | `DER` | AC DER schedule conflicts with CP, BMS or grid profile | Clamp to minimum envelope and flag mismatch | `0x19`, `0x22` |
| `U5303` | `DER` | TLS 1.2 downgrade attempt on ISO 15118-20 | Session rejected at EVCC, security event logged | `0x19` |
| `U5304` | `DER` | Certified meter pulse interface timeout | Sustain export only where regional rule permits *(assumption)*; else ramp to zero | `0x19`, DID `0xF5A4` |
| `U5401` | `DIA` | Grid profile CRC or calibration version invalid | AC export inhibit until verified calibration restored | `0x2E`, `0x22` |
| `U5402` | `DIA` | SecOC freshness / replay fault | Discard command, zero export on repeated loss | `0x19` |
| `U5403` | `DIA` | `0x29` / `0x27` brute-force lockout | Diagnostic privilege denied, security event | `0x19`, `0x27` / `0x29` |
| `U5404` | `DIA` | OTA boot verification or RXSWIN mismatch | Rollback last verified A/B slot, export inhibit | `0x19`, DID `0xF5A5` (RXSWIN) |

**Minimum-risk behaviour summary:** fail-silent on corrupted E2E or invalid caller contract; limp-home is **not** permitted for grid-code protection — any loss of EPS sensing, islanding confidence, dual-inverted enable consistency, isolation or HVIL transitions directly to grid-disconnected safe state. ISO 26262-9:2018 Clause 5 / Table 1 decomposition *(illustrative `B(D)+B(D)` or `C(D)+A(D)`)* requires documented independence and Clause 7 dependent-failure analysis between `SWC-EN-V2G-ISLAND` and `ECU-EN-V2L` power-stage protection, including separate supply/clock/comparator paths (SEooC-FFI caveat). ISO 21448:2022 SOTIF applies *(assumption pending OEM analysis)* to intended-function insufficiencies such as undetected EPS loss or ambiguous pilot state without E/E fault; it complements, and does not replace, IEEE 1547-2018 grid-code certification.

---

## 8. Calibration Ledger and Residual Gaps

1. **Regional grid-code matrix (discovery §6 row 3, Open):** certified anti-islanding trip times, voltage/frequency ride-through categories, ROCOF thresholds, volt-var / volt-watt curves and reactive capability per market; all numeric windows in this dossier remain *(illustrative)* / *(assumption)*.
2. **OEM HARA/TARA and FTTI:** confirm `SG-EN-V2G-001` ASIL allocation, local trip FTTI, exact ISO 26262-9:2018 decomposition tuple and dependent-failure analysis with `ECU-EN-V2L`, `ECU-SY-SAFE` and `ECU-PT-HV-JB`.
3. **EVCC AC DER service mapping:** confirm [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html) AC DER message/schedule semantics, ServiceID handling with `AC_BPT`, and conformance against paired SECC and utility backends; low cross-brand V2G interoperability remains an ecosystem gate ([IEA V2G technology](https://www.iea.org/reports/vehicle-to-grid-technology), accessed 2026-12-26).
4. **Utility settings ownership and certified metering:** divide responsibility between EVSE SECC, utility backend and vehicle HSM; define tamper-evident meter snapshot and billing-data minimisation.
5. **UN R10 export-mode EMC and UN R100 / ISO 6469-3 isolation supervision:** confirm EMC scope for grid export and OEM isolation trip margin above the class-B2 regulatory floor.
6. **Catalogue ratification:** main agent to ratify the `ECU-EN-V2G` split from `ECU-EN-V2L` (`G-D6-04`) in [COVERAGE_MANIFEST.md](./COVERAGE_MANIFEST.md) and the 01c master catalogue; this dossier does not alter sibling files.
7. **Diagnostic allocation:** confirm concrete DTC/DID/RID numbers, `0x29` versus `0x27` per-variant coexistence policy, and RXSWIN readout mapping against the OEM diagnostic specification.

---

## Reality Cross-Check

| Claim in this dossier | Primary-source reality | Implication / gap |
|---|---|---|
| `ECU-EN-V2G` is a separate P0 canonical entry required beyond the 153-ID catalogue | [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 3 and §3 (accessed 2026-12-26) state `ECU-EN-V2L` bundles V2L and V2G although AC grid export needs DER interconnection, anti-islanding and utility settings that ISO 15118-20 alone does not provide; §6 row 3 marks the grid-code matrix `Open`. | The split is a **proposed Wave B canonical addition**, not yet ratified in [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md). `ECU-EN-V2L` still documents its own `SWC-EN-V2L-SYNC` and `SWC-EN-V2L-ISLAND`; main-agent calibration must determine whether those SWCs move into `ECU-EN-V2G` or remain as the G1 power-stage execution path supervised by `ECU-EN-V2G`. |
| IEEE 1547-2018 provides DER-to-EPS interconnection and interoperability | [IEEE 1547-2018](https://standards.ieee.org/ieee/1547/5915/) (accessed 2026-12-26) is the primary DER interconnection standard; [discovery §6 row 3](../audits/missing-ecu-discovery.md) explicitly calls for a grid-code matrix of anti-islanding, voltage/frequency ride-through, reactive capability and utility settings ownership. | No numeric trip time, ride-through category or volt-var curve is asserted as sourced here: live standard text could not be retrieved during this dossier run (web search rate-limited, primary URL fetches returned 403/ECONNRESET/client-rendered empty). All grid-code numbers are *(illustrative)* / *(assumption)* until the certified matrix is attached. |
| ISO 15118-20/Amd 1:2026 adds the AC DER service | [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html) formal title adds "AC DER service, MCS service, and improved security concept" (accessed 2026-12-26); [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) and its [public copy](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) establish EVCC as TLS client `[V2G20-2362]`, mandatory TLS 1.3 `[V2G20-1264]`, no application data before handshake `[V2G20-2363]`, TLS 1.2 restricted to ISO 15118-2 `[V2G20-2359]` and ServiceIDs 1 (`AC`), 5 (`AC_BPT`), 6 (`DC_BPT`). | The exact AC DER message fields, schedule semantics and interop status of Amd 1:2026 remain an open conformance item; `ECU-EN-V2G` models a bounded numeric adapter to G1, never a TLS/IP stack inside the safety partition. |
| V2G is standards-ready but not production-commodity | [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.9/§2.10 and `G-D6-04` (accessed 2026-12-26) record V2L production at ~3.6-3.7 kW and V2G as standards-complete but low-volume / ecosystem-gated with low cross-brand interoperability ([IEA V2G technology](https://www.iea.org/reports/vehicle-to-grid-technology), accessed 2026-12-26). | `ECU-EN-V2G` must stay `Forward-looking` / `programme-gated`; it must not inherit production V2L maturity or claim type approval without paired EVSE, certified meter and utility settings evidence. |
| ASIL-D grid-disconnect safety path | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) excludes electric shock, fire, smoke, heat, radiation, toxicity, flammability, reactivity, corrosion and energy release **unless directly caused by malfunctioning behaviour of safety-related E/E systems**; [ISO 26262-9:2018 Table 1 and Clause 7](https://www.iso.org/standard/68391.html) govern decomposition and dependent failures (accessed 2026-12-26). | `ASIL-D` covers E/E malfunction (spurious export enable, frozen anti-islanding loop, corrupted EPS reading). Direct shock and isolation resistance are verified against [UN R100](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng) / [ISO 6469-3:2021](https://www.iso.org/standard/81746.html); ISO 21448:2022 SOTIF *(assumption)* covers functional insufficiencies such as undetected EPS loss. |
| UDS `0x27` versus `0x29` and UN R156 01-series update traceability | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) retains `0x27` SecurityAccess alongside `0x29` Authentication (APCE/ACR); [UN R156 01 series](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) in force 2026-06-04 adds dedicated RXSWIN per affected approval (`7.1.1.3`, `7.1.4`, `7.2.1.2`) (accessed 2026-12-26). | A pure `0x29` policy breaks legacy workshop tooling; this dossier specifies `0x29` primary with variant-coded `0x27` fallback and RXSWIN assignment for any grid-code-relevant update. |

---

## References

- ISO 15118-20:2022/Amd 1:2026 — Road vehicles — Vehicle to grid communication interface — Part 20: Amendment 1 (AC DER service, MCS service, improved security concept): https://www.iso.org/standard/87920.html (accessed 2026-12-26)
- IEEE 1547-2018 — IEEE Standard for Interconnection and Interoperability of Distributed Energy Resources with Associated Electric Power Systems Interfaces: https://standards.ieee.org/ieee/1547/5915/ (accessed 2026-12-26)
- ISO 15118-20:2022 — 2nd generation network layer and application layer requirements: https://www.iso.org/standard/77845.html (accessed 2026-12-26)
- ISO 15118-20:2022 public copy (USDOT / ANSI NEVI permission) — `[V2G20-1235]`, `[V2G20-1264]`, `[V2G20-2359]`, `[V2G20-2362]`, `[V2G20-2363]`, Table 204 ServiceIDs: https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf (accessed 2026-12-26)
- CharIN — Implementation Guide for TLS with ISO 15118 (2026-04-18): https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf (accessed 2026-12-26)
- IEC 61851-1:2017 — Electric vehicle conductive charging system — Part 1: General requirements, Annex A (CP PWM) and Annex B (proximity): https://webstore.iec.ch/en/publication/33644 ; public Annex A copy https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf (accessed 2026-12-26)
- IEC 62196-2:2025 — Plugs, socket-outlets, vehicle connectors and vehicle inlets — Part 2 (AC pin and contact-tube accessories): https://cdn.standards.iteh.ai/samples/iec/iec-62196-2-2025/3f1fcf4c55d9418dbaa885c311bb446d/iec-62196-2-2025.pdf (accessed 2026-12-26)
- ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety: https://www.iso.org/standard/81746.html (accessed 2026-12-26)
- UN Regulation No. 100 (EUR-Lex 2024/1955) — Electric power-train safety: https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng (accessed 2026-12-26)
- UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583) — Electromagnetic compatibility: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- ISO 26262-3:2018 — Functional safety — Part 3: Concept phase (HARA, Safety Goals, scope note): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-5:2018 — Functional safety — Part 5: Product development at the hardware level: https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO 26262-9:2018 — Functional safety — Part 9: ASIL-oriented and safety-oriented analyses (Clause 5 / Table 1 decomposition, Clause 7 dependent failures): https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/77490.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- ISO 14229-1:2026 — Road vehicles — Unified diagnostic services (UDS) — Part 1: Specification and requirements (`0x27` SecurityAccess, `0x29` Authentication): https://www.iso.org/standard/87962.html (accessed 2026-12-26)
- UN Regulation No. 156 01 series — Software updates and Software Update Management System (RXSWIN, in force 2026-06-04): https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf (accessed 2026-12-26)
- AUTOSAR R26-11 — Classic Platform SWS Diagnostic Communication Manager: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)
- AUTOSAR FO PRS E2E Protocol R24-11 — Profile 4 / Profile 5 CRC, counter and Data ID: https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
- ISO 16750-2:2023 — Road vehicles — Environmental conditions and testing — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- ISO 16750-4 — Road vehicles — Environmental conditions and testing — Part 4: Climatic loads: https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- IEA — Vehicle-to-grid technology (V2G deployment and interoperability assessment): https://www.iea.org/reports/vehicle-to-grid-technology (accessed 2026-12-26)
