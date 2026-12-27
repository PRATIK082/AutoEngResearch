# SWC-IF-AMP-SPKPROT

**Parent ECU:** `ECU-IF-AMP`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-amp.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-amp.md).

### 5.4 `SWC-IF-AMP-SPKPROT` — Speaker Load & DC Protection

**Block architecture (Diagram D18).** Traces `REQ-IF-AMP-P02`, `REQ-IF-AMP-F03`.

```mermaid
flowchart LR
  LOAD["Speaker current and voltage sense"] --> LS["R_LoadSense open short impedance"]
  LOAD --> DC["R_TripGuard DC offset and overcurrent"]
  LS --> FL["R_FaultLatch per channel"]
  DC --> FL
  FL --> GATE["Dual-inverted channel enable gate"]
  GATE --> CH["SWC-IF-AMP-CH"]
  FL --> DEM["B2573 with channel mask snapshot"]
```

**Decision flowchart (Diagram D19).** Traces `REQ-IF-AMP-S01`, `REQ-IF-AMP-D03`.

```mermaid
flowchart TD
  SAMPLE["1 ms load sample illustrative"] --> OC{"Overcurrent or DC offset"}
  OC -- "Yes" --> TRIP["Trip channel within 5 ms illustrative"]
  OC -- "No" --> OPEN{"Open load or short detected"}
  OPEN -- "Yes" --> DEB{"Persists beyond debounce assumption"}
  DEB -- "No" --> NOM["Nominal load"]
  DEB -- "Yes" --> TRIP
  OPEN -- "No" --> NOM
  TRIP --> DEM["Latch B2573 and keep chime lane active"]
```

**Sequence diagram (Diagram D20).** Speaker short trip and workshop verification (traces `UC-IF-AMP-04`, `UC-IF-AMP-07`).

```mermaid
sequenceDiagram
  participant SPK as "Speaker harness"
  participant PROT as "SWC-IF-AMP-SPKPROT"
  participant CH as "SWC-IF-AMP-CH"
  participant DEM as "ECU-SY-DEM"
  SPK->>PROT: Overcurrent and DC offset sample
  PROT->>CH: Assert channel enable off within 5 ms illustrative
  PROT->>DEM: Latch B2573 with channel mask
  Note over PROT,CH: "Adjacent channels and chime lane unaffected"
  DEM->>PROT: 0x29 Authentication plus 0x31 speaker sweep in PARK
  PROT-->>DEM: Sweep pass and fault cleared
```

**State machine (Diagram D21).** Traces `REQ-IF-AMP-P02`, `REQ-IF-AMP-D03`.

```mermaid
stateDiagram-v2
  [*] --> PROT_INIT
  PROT_INIT --> OK: Load impedance nominal
  OK --> DEBOUNCE: Suspect open or short
  DEBOUNCE --> OK: Fault clears within debounce
  DEBOUNCE --> TRIPPED: Persistent fault or overcurrent
  OK --> TRIPPED: DC offset or overcurrent
  TRIPPED --> OK: 0x31 sweep pass in PARK
```

**Inputs / outputs and failure handling.** `CH_LoadSense` (1 ms), `CH_TripFlag` (out), `CH_ChEnableGate` (dual-inverted out), `CH_DemEvent` (out). On short or DC offset the affected channel is hardware-gated off without affecting the retained chime lane; `0x31` speaker sweep aborts when drive state is active *(assumption)*; `0x85` never masks protection DFCs. DTCs `B2573`, `B1342` *(illustrative)*.

---

## 6. End-to-End Timing and Safe-State Summary

Diagram D22 — acoustic warning path timing and load-shed view (traces `REQ-IF-AMP-P01`, `REQ-IF-AMP-S01`, `REQ-IF-AMP-E03`):

```mermaid
sequenceDiagram
  participant AUD as "ECU-IF-AUD"
  participant A2B as "SWC-IF-AMP-A2B"
  participant CH as "SWC-IF-AMP-CH"
  participant CDC as "ECU-IF-CDC"
  AUD->>A2B: Downstream SCF 48 kHz with 16-bit CRC
  A2B->>CH: Verified TDM slots within 50 us bus transport
  AUD->>CH: duck_req and chime_req
  CH->>CH: Ramp media down and assert retained chime lane
  CDC->>CH: shed_level 2 crank dip
  Note over CH: "Shed media amplification only chime lane retained"
```

End-to-end acoustic budget: A2B bus transport < 50 us at 48 kHz [R1] + DSP/ducking buffer < 10 ms *(illustrative)* + speaker-protection trip < 5 ms *(illustrative)*; thermal derate acts before output shutdown *(assumption)*. The < 50 us figure is a published bus transport bound [R1], while the 10 ms buffer and 5 ms trip are engineering targets requiring OEM and transducer calibration; all remain open items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-AMP` | Open gap / action |
|---|---|---|---|
| A2B is a single-main, multi-subordinate daisy-chain, not a ring; two-sample transport < 50 us at 48 kHz and 16-bit SCF/SRF CRC | AD242x Technical Reference and A2B 1.0 Solutions [R1] | `ECU-IF-AMP` is modelled as an A2B subordinate on the single-main daisy-chain; 20.83 us superframe, 50 Mbps bus and 16-bit CRC match [R1] | Confirm discoverable subnode count (<= 10 on AD242x), <= 15 m span, total cable length and segment-break chime reroute strategy per variant |
| Public cluster platform documentation cites ASIL-B tell-tale rendering and ASIL-A audio chime driver | D5 web evidence §3 [R12] | Separate ASIL-A chime lane contained from QM media channels is *(illustrative)*, not a standard-mandated split | Complete OEM HARA, FTA/FMEDA/DFA and hardware isolation evidence for the chime lane |
| DSP/ducking buffer is separate from A2B bus latency | D5 web evidence §3 [R12]; [R1] | < 50 us is the bus transport bound; < 10 ms is applied only to DSP/ducking buffering *(illustrative)* | Measure end-to-end chime onset on target DSP and transducer set |
| UN R10 07 series EMC immunity covers 20 MHz–6 GHz for immunity-related ESA functions | UN R10 07 series [R2]; D5 web evidence §2 | EMC envelope and manufacturer RF statement are in scope for the rim amplifier and any radio module sharing the harness | Confirm chamber test levels, harness length and load-dump/cold-crank ride-through on bench |
| ISO 21448:2022 SOTIF addresses unintended acoustic masking without internal fault | ISO 21448:2022 [R5] | High-volume media and ANC injection masking exterior horn or siren cues is captured in `HAZ-IF-AMP-009` | Complete acoustic-masking analysis and exterior-warning audibility test |
| `0x27` and `0x29` are distinct UDS services in ISO 14229-1:2026 | ISO 14229-1:2026 §9.4 and §9.6 [R3] | `0x29` APCE/ACR preferred for coding authorization; `0x27` seed-key retained for legacy tools | Record UDS edition per ECU and tester in diagnostic specification |
| UN R155/R156 security and update obligations apply to rim audio firmware | UN R155 [2025/5] [R7], UN R156 01 series [R8] | HSM key storage, authenticated channel-map coding, signed A/B staging, RXSWIN DID and gPTP-stamped security events map to CSMS/SUMS controls | Confirm rollback timing and key lifecycle with CSMS |
| Power, thermal and timing figures are engineering placeholders | D5 web evidence §3 *(illustrative / assumption)* | 20–80 W active, 85 degC derate, 125 degC shutdown, 10 ms ducking and 5 ms protection trip are not OEM published values | Measure on selected class-D stage, heat sink and speaker load before series calibration |

---

## References

1. `[R1]` AD2426/AD2427/AD2428 A2B Transceiver Technical Reference and A2B 1.0 Solutions (50 Mbps, 48 kHz superframe 20.83 us, < 50 us deterministic transport, 16-bit SCF/SRF CRC, up to 32 up/down channels, <= 10 discoverable AD242x subnodes, <= 15 m between nodes, up to 50 W bus power) — https://www.analog.com/media/en/technical-documentation/user-guides/ad242x-trm.pdf · https://analog.com/en/solutions/a2b-audio-bus/a2b-audio-bus-solutions.html — accessed 2026-12-26.
2. `[R2]` UN Regulation No. 10, 07 series of amendments — Uniform provisions concerning the approval of vehicles with regard to electromagnetic compatibility (20 MHz–6 GHz immunity, para 3.1.8 RF statement) — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf — accessed 2026-12-26.
3. `[R3]` ISO 14229-1:2026 — Road vehicles, Unified diagnostic services (UDS), Part 1: Application layer (§9.4 SecurityAccess 0x27, §9.6 Authentication 0x29 with APCE and ACR) — https://www.iso.org/standard/87962.html · https://webstore.ansi.org/preview-pages/ISO/preview_ISO%2B14229-1-2026.pdf — accessed 2026-12-26.
4. `[R4]` ISO 26262-9:2018 — Road vehicles, Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9, 5.4.10, Clause 6 coexistence/FFI, Clause 7 dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
5. `[R5]` ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html — accessed 2026-12-26.
6. `[R6]` AUTOSAR Adaptive Platform R24-11 — Release Overview and Specification of Diagnostics, plus Classic Platform diagnostic and secure-communication baseline — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26.
7. `[R7]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system (para 7.3.3, 7.3.7, Annex 5 Table B2 M11/M16) — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng/pdf — accessed 2026-12-26.
8. `[R8]` UN Regulation No. 156 (01 series, in force 2026-06-04) — Software update and software update management system (RXSWIN, integrity protection, rollback/safe state) — https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-156.en.pdf — accessed 2026-12-26.
9. `[R9]` AUTOSAR Foundation Release Overview R26-11 (published 2026-12-01, current standards baseline) — https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available · https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf — accessed 2026-12-26.
10. `[R10]` ISO 16750-2 cold-crank and ASIL-B cold-crank engineering reference (2.8 V for 15 ms example) — https://www.analog.com/en/resources/technical-articles/dont-get-cold-feet-with-your-asilb-coldcrank-specifications.html — accessed 2026-12-26.
11. `[R11]` A2B applications article (deterministic phase-aligned latency motivation for ANC/RNC and in-car communications) — https://www.analog.com/en/resources/analog-dialogue/articles/the-a-to-z-of-a2b-applications.html — accessed 2026-12-26.
12. `[R12]` D5 web-evidenced reality cross-check (public cluster ASIL-A chime driver and ASIL-B tell-tale benchmark, A2B bus versus DSP buffer distinction) — [../web-evidence/05-infotainment-connectivity-hmi.md](../web-evidence/05-infotainment-connectivity-hmi.md) — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).
