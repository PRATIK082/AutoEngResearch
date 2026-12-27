# SWC-IF-IC-LEGIB

**Parent ECU:** `ECU-IF-IC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-ic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-ic.md).

### 5.4 `SWC-IF-IC-LEGIB` — ISO 15008/16505 Guard and QM Decoration Bridge

**Block architecture (Diagram D10).** Traces `REQ-IF-IC-F04`, `REQ-IF-IC-S04`, `REQ-IF-IC-SEC01`. `R_LegibilityCheck` verifies contrast, luminance, colour combination, character dimensions and image-stability margins per ISO 15008 [R8]; `R_MirrorGate` inhibits any camera-monitor mirror replacement view unless ISO 16505 prerequisites (image quality, gaze angle, field of view) are satisfied [R9]. QM decoration reads permitted state via the AUTOSAR AP R24-11 VSS/VISS gateway [R5][R6].

```mermaid
flowchart LR
  THEME["Variant theme and luminance sensor"] --> LC["R_LegibilityCheck ISO 15008"]
  CMS["Camera-monitor feed"] --> MG["R_MirrorGate ISO 16505"]
  LC --> GATE["Safe theme and layer policy"]
  MG --> GATE
  GATE --> TEL["SWC-IF-IC-TELLTALE render"]
  GW["AUTOSAR AP VSS VISS gateway"] --> VB["R_VissBridge QM decoration only"]
  VB --> GATE
  LC --> DEM["ECU-SY-DEM B2573"]
  MG --> DEM
```

**Decision flowchart with fail-safe branch (Diagram D11).** Traces `UC-IF-IC-05`, `REQ-IF-IC-S04`.

```mermaid
flowchart TD
  SURF["Cluster surface request"] --> L15008{"ISO 15008 contrast font and stability OK"}
  L15008 -- "No" --> SAFE["Fail-safe high-contrast theme and latch B2573"]
  L15008 -- "Yes" --> CMS{"Camera-monitor mirror view requested"}
  CMS -- "No" --> OK["Render ISO 15008 compliant surface"]
  CMS -- "Yes" --> L16505{"ISO 16505 prerequisites satisfied"}
  L16505 -- "No" --> INHIB["Inhibit mirror view and retain mandatory tell-tales"]
  L16505 -- "Yes" --> OK
  SAFE --> TEL["Forward to TELLTALE"]
  INHIB --> TEL
```

**Sequence diagram (Diagram D12).** Legibility regression and mirror-view inhibition (traces `UC-IF-IC-05`, `REQ-IF-IC-D02`).

```mermaid
sequenceDiagram
  participant SENS as "Ambient and luminance sensors"
  participant LEG as "SWC-IF-IC-LEGIB"
  participant TEL as "SWC-IF-IC-TELLTALE"
  participant CMS as "Camera-monitor feed"
  participant DEM as "ECU-SY-DEM"
  SENS->>LEG: Low contrast margin and high image instability
  LEG->>LEG: R_LegibilityCheck detects ISO 15008 regression
  LEG->>TEL: Apply safe high-contrast theme fallback
  LEG->>DEM: Latch B2573 with power_mode snapshot
  CMS->>LEG: Mirror replacement view available
  LEG->>LEG: R_MirrorGate checks ISO 16505 prerequisites
  LEG->>TEL: Inhibit mirror view while retaining tell-tales
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_LumSensor` | In | Ambient light and panel luminance | lux, cd/m2 | 100 ms | Sensor plausibility |
| `CH_CmsState` | In | Camera-monitor image-quality and gaze status | Struct | Event | E2E from camera-monitor path |
| `CH_VissDecor` | In | QM decoration requests and authorisation claims | JSON over TLS | Event | VSS/VISS gateway deny-by-default [R5] |
| `CH_SafeTheme` | Out | Approved theme ID and mirror-view inhibit flag | Enum, bool | Event | ASIL-B(B) guard channel |

**Scheduling and calibration.** 20 ms cyclic / event *(illustrative)*, ≤ 2 ms WCET *(illustrative)*. Calibration: ISO 15008 contrast/character-height margins per variant and viewing distance [R8]; ISO 16505 image-quality and gaze-angle test procedures [R9]; NHTSA <= 2 s single glance and <= 12 s cumulative eyes-off-road for visual-manual tasks *(secondary guideline [R18])*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Contrast/luminance/stability regression | `R_LegibilityCheck` | Safe high-contrast theme; mandatory tell-tales retained | `B2573` | `0x2E` theme coding under `0x29` auth |
| Camera-monitor prerequisites lost | `R_MirrorGate` | Inhibit mirror replacement view | `B1291`, `B2573` | `0x19` snapshot; ISO 16505 diagnostic record |
| Unauthorised QM decoration | VSS/VISS authorisation check | Deny by default; security event | `U2101` | `0x22` DID `F195`; IdsM log |

---

## 6. End-to-End Timing and Safe-State Summary

```mermaid
sequenceDiagram
  participant PWR as "ECU-EN-PWR"
  participant ISL as "Safety island E2E TELLTALE FAILSAFE"
  participant QM as "QM guest decoration"
  participant PANEL as "Cluster panel and backlight"
  participant AUD as "ECU-IF-AUD"
  PWR->>ISL: KL30 wake and independent eFuse supply stable
  ISL->>PANEL: Direct early tell-tale surface ready first
  ISL->>QM: Release verified guest boot
  QM->>ISL: Compositor handshake and frame_live established
  Note over ISL,QM: "QM decoration only after safety surface confirmed"
  ISL->>ISL: Valid E2E tell-tale_req received and arbitrated
  ISL->>PANEL: Present warning within 20 ms illustrative FTTI
  ISL->>AUD: Request chime and media ducking
  Note over ISL,PANEL: "On frame_live miss ISL bypasses QM and drives direct panel pattern"
```

End-to-end FTTI budget *(illustrative pending OEM HARA)*: E2E reception and verification ≤ 2 ms → priority arbitration ≤ 2 ms → safety-island render ≤ 10 ms → backlight/panel scan ≤ 4 ms → acoustic chime request ≤ 2 ms, total < 20 ms; GMSL2 link FEC contributes 720 ns at 6 Gbps or 1 440 ns at 3 Gbps [R16]. Public benchmarks (< 16 ms speed update, < 1 s cluster cold start) are secondary references, **not** normative FTTI; all internal numbers remain open calibration items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-IC` | Open gap / action |
|---|---|---|---|
| ASIL-B tell-tale rendering is production practice, but FFI claims require dependent-failure evidence | Public cluster ASIL-B tell-tale path [D5 web evidence §1.2]; ISO 26262-9:2018 Clause 5.4.9, 5.4.10, Clauses 6–7 [R14] | ASIL-B(B) `E2E`/`TELLTALE`/`FAILSAFE` + QM(B) decoration with arbitration not decomposed; direct panel fallback included | Complete IOMPU/S2TT page-table plan, shared-cache interference analysis and DFA before claiming decomposition |
| GMSL2 transport and FEC are sourced; display timing benchmarks are not normative | GMSL2 channel specification [R16]; public cluster benchmarks [D5 web evidence §1.2] | FEC 720 ns / 1 440 ns cited from [R16]; 20 ms FTTI, 50 ms touch and < 16 ms speed update are *(illustrative / secondary)* | Replace illustrative FTTI with OEM HARA-derived value and measure panel scan + compositor queue |
| ISO 15008 explicitly excludes superimposed HUD information and maps; ISO 16505 governs mirror replacement | ISO 15008:2017 [R8], ISO 16505:2019/Amd 1:2021 [R9] | `SWC-IF-IC-LEGIB` gates cluster legibility and any regulated camera-monitor view; HUD AR overlays are covered in `ecu-if-hud.md` [R8] limitation noted | Run ISO 15008 optical verification and ISO 16505 gaze/image-quality tests for mirror-equipped variants |
| UN R10 07-series lists warning lamps and indirect vision among immunity-related functions | UN R10 07 series [R10]; consolidated EUR-Lex 2026/2583 | Cluster tell-tale path qualified over 20 MHz–6 GHz including 2–6 GHz radiated immunity | Complete ALSE/BCI test with tell-tale status monitored and publish RF statement if fitted |
| Cold-crank backlight and ASIL-B drivers are production practice | Public cold-crank example 2.8 V / 15 ms before 6 V [R17]; ASIL-B backlight diagnostic context | Independent eFuse and ASIL-B backlight supervision modeled in `FAILSAFE`; 5–15 W partition power is *(illustrative)* | Measure on selected SoC/panel and backlight driver before series calibration |
| AUTOSAR AP R24-11 VSS/VISS gateway protects non-AUTOSAR QM decoration clients | AUTOSAR AP R24-11 Automotive API Gateway [R5], Firewall/IdsM [R6] | QM decoration behind deny-by-default authorisation with no write path to ASIL-B arbitration | Confirm VISS path catalogue and role claims; audit `0x85` exclusion of safety events |

---

- **Vehicle-level failure-point handoff (`VLP-023` (P0-5)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), thermal-runaway warning presentation must reach the driver on the ASIL-B tell-tale path with independent supply even when the CMU chain or `HPC-CENTRAL` is lost; egress warning proof remains open *(residual vehicle-level proof item)*.
## References

1. `[R1]` AUTOSAR Adaptive Platform R24-11 — Release Overview (IEEE 1722 signal-service translation, transport fault conditions, MACsec, DDS) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf — accessed 2026-12-26.
2. `[R2]` AUTOSAR Adaptive Platform R24-11 — Specification of Diagnostics (UDS ISO 14229-1, DoIP ISO 13400-2, SOVD, SoftwareCluster diagnostic servers, authorization, SecurityEvents) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26.
3. `[R3]` AUTOSAR Adaptive Platform R24-11 — Specification of Update and Configuration Management (version reporting, resource check, validation, rollback) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
4. `[R4]` AUTOSAR Adaptive Platform R24-11 — Specification of Communication Management (SOME/IP, DDS, MACsec, E2E protection) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
5. `[R5]` AUTOSAR Adaptive Platform R24-11 — Specification of Automotive API Gateway (VSS/VISS data-centric API for non-AUTOSAR clients, authorisation) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf — accessed 2026-12-26.
6. `[R6]` AUTOSAR Adaptive Platform R24-11 — Specification of Firewall and Specification of IdsM — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Firewall.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_IdsM.pdf — accessed 2026-12-26.
7. `[R7]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
8. `[R8]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation (excludes superimposed HUD information, maps and pictorial images) — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
9. `[R9]` ISO 16505:2019/Amd 1:2021 — Camera-monitor systems safety, ergonomics and performance (applies to regulated mirror replacement views) — https://www.iso.org/standard/72000.html · https://www.iso.org/standard/79475.html — accessed 2026-12-26.
10. `[R10]` UN Regulation No. 10, 07 series of amendments (in force 2025-06-12; consolidated EUR-Lex 2026/2583) — vehicle/ESA EMC immunity 20 MHz–6 GHz, immunity-related functions including warning lamps and indirect vision, paragraph 3.1.8 RF statement — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf · https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng — accessed 2026-12-26.
11. `[R11]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202500005 — accessed 2026-12-26.
12. `[R12]` UN Regulation No. 156 — Software update and software update management system (RXSWIN via OBD, rollback/safe state) — https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf — accessed 2026-12-26.
13. `[R13]` ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering (TARA) — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
14. `[R14]` ISO 26262-9:2018 — Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9 decomposition schemas, Clause 5.4.10 independence, Clause 6 coexistence/FFI, Clause 7 dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
15. `[R15]` ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html — accessed 2026-12-26.
16. `[R16]` GMSL2 channel specification (3 Gbps or 6 Gbps forward, 187 Mbps reverse, FEC 720 ns at 6 Gbps / 1 440 ns at 3 Gbps) — https://www.analog.com/media/en/technical-documentation/user-guides/gmsl2-channel-specification-user-guide.pdf — accessed 2026-12-26.
17. `[R17]` ISO 16750-2 cold-crank example (2.8 V for 15 ms before recovery to 6 V) — https://www.analog.com/en/resources/technical-articles/dont-get-cold-feet-with-your-asilb-coldcrank-specifications.html — accessed 2026-12-26.
18. `[R18]` NHTSA visual-manual driver distraction guidelines (<= 2 s single glance, <= 12 s cumulative eyes-off-road) — https://federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices — accessed 2026-12-26.
19. `[R19]` ISO 15118-20:2022 + ISO 15118-20:2022/Amd 1:2026 — Vehicle to grid communication interface (read-only charging-status tell-tale context; TLS 1.3 for every session) — https://www.iso.org/standard/77845.html · https://www.iso.org/standard/87920.html — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).
