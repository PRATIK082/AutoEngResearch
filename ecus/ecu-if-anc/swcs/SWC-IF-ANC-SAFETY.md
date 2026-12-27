# SWC-IF-ANC-SAFETY

**Parent ECU:** `ECU-IF-ANC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-anc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-anc.md).

### 5.4 `SWC-IF-ANC-SAFETY` — Hard Mute & Acoustic-Masking Guard

**Block architecture (Diagram D18).** Traces `REQ-IF-ANC-F02`, `REQ-IF-ANC-S01`, `REQ-IF-ANC-SEC01`.

```mermaid
flowchart LR
  SEC["anc_secondary from PHASE"] --> MUTE["R_MuteInterlock dual inverted enable"]
  FAULT["Reference CRC mic or divergence fault"] --> MUTE
  CHIME["chime_req and exterior alert flag"] --> GUARD["R_ChimeGuard"]
  MASK["SOTIF acoustic masking monitor"] --> SOTIF["R_SotifMask"]
  GUARD --> MUTE
  SOTIF --> MUTE
  MUTE -- "enabled" --> AUD["ECU-IF-AUD secondary injection"]
  MUTE -- "muted" --> SAFE["Media and chime lane intact"]
  MUTE --> DEM["B22A1 B1342 and gPTP snapshot"]
```

**Decision flowchart (Diagram D19).** Traces `REQ-IF-ANC-S02`, `REQ-IF-ANC-E03`.

```mermaid
flowchart TD
  TICK["1 ms safety gate illustrative"] --> HW{"Hardware mic mute active"}
  HW -- "Yes" --> OFF["Assert hard mute and recording indication"]
  HW -- "No" --> FLT{"Reference CRC or divergence fault"}
  FLT -- "Yes" --> OFF
  FLT -- "No" --> CHIME{"chime_req or exterior alert"}
  CHIME -- "Yes" --> OFF
  CHIME -- "No" --> SHED{"shed_level active"}
  SHED -- "Yes" --> OFF
  SHED -- "No" --> MASK{"SOTIF masking guard permissive"}
  MASK -- "Yes" --> ON["Permit bounded secondary injection"]
  MASK -- "No" --> OFF
  OFF --> DEM["Report Dem and keep chime lane audible"]
```

**Sequence diagram (Diagram D20).** Chime and mic-privacy mute contention (traces `UC-IF-ANC-03`, `UC-IF-ANC-06`).

```mermaid
sequenceDiagram
  participant AUD as "ECU-IF-AUD"
  participant MIC as "ECU-IF-MIC"
  participant SAFE as "SWC-IF-ANC-SAFETY"
  participant OUT as "Cabin audio and chime lane"
  AUD->>SAFE: chime_req and duck_req
  SAFE->>OUT: Hard mute anc_secondary within 10 ms illustrative
  AUD->>OUT: Assert chime on retained lane
  MIC->>SAFE: Hardware mic_mute_state asserted
  SAFE->>OUT: Keep ANC muted and confirm recording indication
  Note over SAFE,OUT: "Exterior horn and siren cues remain audible"
```

**State machine (Diagram D21).** Traces `REQ-IF-ANC-F02`, `REQ-IF-ANC-S01`.

```mermaid
stateDiagram-v2
  [*] --> ANC_MUTED
  ANC_MUTED --> ACTIVE: All references valid and chime guard permissive
  ACTIVE --> ANC_MUTED: Chime exterior alert mic mute or fault
  ACTIVE --> ANC_MUTED: Supply shedding or thermal limit
  ANC_MUTED --> ACTIVE: Fault cleared and calibration confirmed
```

**Inputs / outputs.** `CH_AncSecondary` (in), `CH_FaultVec` (in), `CH_ChimeReq` (in), `CH_MicMute` (hardware interlock), `CH_HardMuteCmd` (out to `ECU-IF-AUD`), `CH_SecEvent` (out to `ECU-SY-SOC`). Dual-inverted mute enable storage; `0x85` denied for mic-mute and instability events; `0x31` calibration aborts when drive state is active *(assumption)*. DTCs `B22A1`, `B1342`, `U2103`, `U3000` *(illustrative)*.

---

## 6. End-to-End Timing and Safe-State Summary

Diagram D22 — reference-to-secondary and hard-mute timing view (traces `REQ-IF-ANC-P01`, `REQ-IF-ANC-P02`, `REQ-IF-ANC-S02`):

```mermaid
sequenceDiagram
  participant MIC as "ECU-IF-MIC"
  participant A2B as "SWC-IF-ANC-A2B"
  participant REF as "SWC-IF-ANC-REF"
  participant SAFE as "SWC-IF-ANC-SAFETY"
  participant AUD as "ECU-IF-AUD"
  MIC->>A2B: 48 kHz reference PCM with 16-bit SCF CRC
  A2B->>REF: Phase-aligned PCM within 50 us bus transport
  REF->>SAFE: Aligned reference and order vector
  SAFE->>AUD: Bounded anc_secondary injection
  AUD->>MIC: chime_req arrives
  SAFE->>AUD: Hard mute anc_secondary within 10 ms illustrative
  Note over SAFE,AUD: "Safety chime amplitude unaffected by ANC"
```

End-to-end control budget: A2B bus transport < 50 us at 48 kHz [R1] + DSP/ducking buffer < 10 ms *(illustrative)* + hard-mute reaction < 10 ms *(illustrative)*. The < 50 us figure is a published transport bound [R1]; the 10 ms buffer and mute values are engineering targets requiring OEM acoustic calibration. Exterior-warning audibility and howling margins are evaluated under ISO 21448:2022 SOTIF [R2] and remain open items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-ANC` | Open gap / action |
|---|---|---|---|
| A2B deterministic two-sample latency and phase alignment are explicitly motivated for ANC/RNC | AD242x Technical Reference and A2B applications article [R1][R10] | `ECU-IF-ANC` relies on < 50 us bus transport at 48 kHz and 16-bit SCF/SRF CRC rather than an unbounded network; daisy-chain is single-main, not a ring | Confirm node count, cable length, clock main selection and secondary-path phase calibration on selected acoustic package |
| SOTIF addresses unintended function hazards without internal fault | ISO 21448:2022 [R2]; ISO 15005 excludes TICS failures [R3] | Acoustic masking of horn/siren/pedestrian cues and positive-feedback instability are captured in `HAZ-IF-ANC-009` | Complete SOTIF hazard analysis and exterior-warning audibility verification |
| ISO 15005 and ISO 15008 govern driver dialogue and visual presentation but not acoustic DSP algorithms | ISO 15005:2017 [R3], ISO 15008:2017 [R4] | Driver-visible ANC status follows dialogue priority and legibility policies; no numeric acoustic attenuation is asserted as normative | Validate any driver-facing status in vehicle; derive acoustic targets from OEM calibrated tests |
| Hardware mic mute and user-visible recording indication are design controls, not a published numeric requirement | `SEC-IF-005` in D5 domain §3.4; UN R155 incident monitoring [R8] | `SWC-IF-ANC-SAFETY` owns a hardware-capable mute interlock and links `mic_mute_state` to the recording indication | Confirm interlock topology and privacy case with OEM TARA |
| `0x27` and `0x29` are distinct UDS services in ISO 14229-1:2026 | ISO 14229-1:2026 §9.4 and §9.6 [R6] | `0x29` APCE/ACR preferred for calibration/coding authorization; `0x27` retained for legacy tools | Record UDS edition per ECU and tester in diagnostic specification |
| UN R10 07-series EMC immunity covers 20 MHz–6 GHz for immunity-related ESA functions | UN R10 07 series [R7]; D5 web evidence §2 | EMC immunity is in scope for the audio DSP and reference harness; no unsafe output allowed during BCI injection | Confirm BCI test levels, harness routing and mute behaviour under disturbance |
| UN R155/R156 security and update obligations apply to ANC firmware | UN R155 [2025/5] [R8], UN R156 01 series [R9] | HSM key storage, authenticated coding, signed A/B staging, RXSWIN DID and gPTP-stamped events map to CSMS/SUMS | Confirm rollback timing and key lifecycle with CSMS |
| Power, thermal and timing figures are engineering placeholders | D5 web evidence §3 *(illustrative / assumption)* | 1–5 W DSP slice, 105 degC junction limit, 10 ms DSP buffer and 10 ms hard mute are not OEM published values | Measure on selected DSP and acoustic package before series calibration |

---

## References

1. `[R1]` AD2426/AD2427/AD2428 A2B Transceiver Technical Reference and A2B 1.0 Solutions (50 Mbps, 48 kHz superframe 20.83 us, < 50 us deterministic transport, 16-bit SCF/SRF CRC, single-main daisy-chain, up to 50 W bus power) — https://www.analog.com/media/en/technical-documentation/user-guides/ad242x-trm.pdf · https://analog.com/en/solutions/a2b-audio-bus/a2b-audio-bus-solutions.html — accessed 2026-12-26.
2. `[R2]` ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html — accessed 2026-12-26.
3. `[R3]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
4. `[R4]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
5. `[R5]` ISO 26262-9:2018 — Road vehicles, Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9, 5.4.10, Clause 6 coexistence/FFI, Clause 7 dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
6. `[R6]` ISO 14229-1:2026 — Road vehicles, Unified diagnostic services (UDS), Part 1: Application layer (§9.4 SecurityAccess 0x27, §9.6 Authentication 0x29 with APCE and ACR) — https://www.iso.org/standard/87962.html · https://webstore.ansi.org/preview-pages/ISO/preview_ISO%2B14229-1-2026.pdf — accessed 2026-12-26.
7. `[R7]` UN Regulation No. 10, 07 series of amendments — Uniform provisions concerning the approval of vehicles with regard to electromagnetic compatibility — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf — accessed 2026-12-26.
8. `[R8]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system (para 7.3.3, 7.3.7, Annex 5 Table B2 M11/M16) — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng/pdf — accessed 2026-12-26.
9. `[R9]` UN Regulation No. 156 (01 series, in force 2026-06-04) — Software update and software update management system (RXSWIN, integrity protection, rollback/safe state, para 7.2.1.2.2) — https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-156.en.pdf — accessed 2026-12-26.
10. `[R10]` A2B applications article (deterministic phase-aligned latency motivation for ANC/RNC and in-car communications) — https://www.analog.com/en/resources/analog-dialogue/articles/the-a-to-z-of-a2b-applications.html — accessed 2026-12-26.
11. `[R11]` AUTOSAR Adaptive Platform R24-11 — Release Overview, Specification of Diagnostics and Specification of Update and Configuration Management — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
12. `[R12]` AUTOSAR Foundation Release Overview R26-11 (published 2026-12-01, current standards baseline) — https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available · https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).
