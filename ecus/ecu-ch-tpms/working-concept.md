# ECU-CH-TPMS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-tpms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-tpms.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-TPMS` is the direct tire-pressure monitoring receiver, dual-market warning evaluator and wheel-ID registry hosted in `ZCU-RR` (with RF receiver front-end and LF wake coils). Wheel-mounted pressure/temperature transmitters report on a regionally type-approved UHF RF band after LF wake; the receiver correlates wheel IDs (auto-location or workshop relearn), latches low-pressure and malfunction tell-tales per the applicable market regime, supervises transmitter battery health, and exposes `CH_TPMS_Press_1..4` (kPa), `CH_TPMS_Temp` and a wheel-ID / tire-radius-correction DID to `ECU-CH-ESC` / `ECU-CH-VDC`.

**Working concept in one sentence:** receive authenticated/counter-checked RF pressure frames -> correlate wheel ID and reject stale or replayed frames -> evaluate market-specific pressure, diffusion and malfunction warning windows -> drive low-pressure/malfunction tell-tales and publish wheel pressure/radius correction with a bounded timeout to chassis consumers.

Primary regulatory anchors (all accessed 2026-12-26):
- **US FMVSS 138 (49 CFR 571.138 S4.2):** low-pressure tell-tale within **20 minutes** after pressure falls to **25 % below cold placard pressure** or the Table 1 minimum activation pressure (MAP), whichever is higher: **140 kPa (20 psi)** P-metric Standard Load, **160 kPa (23 psi)** Extra Load, **200 kPa (29 psi)** Load Range C, **240 kPa (35 psi)** Load Ranges D and E; stowed spare not required ([eCFR 571.138](https://www.ecfr.gov/current/title-49/section-571.138), accessed 2026-12-26).
- **UN R64 (02 series):** warning within **10 minutes** for a puncture of **20 % or 150 kPa** (whichever is higher), within **60 minutes cumulative driving** for diffusion loss of **20 %**, and within **10 minutes** for a malfunction affecting generation/transmission of control or response signals; operation required from **40 km/h or below** up to maximum design speed; UN R10 EMC applies ([EUR-Lex UN R64 02](https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng), accessed 2026-12-26).
- **UN R141 (2021/1463):** tightens to **10 minutes** for 20 % loss with minimum **150 kPa** for C1 tyres and **220 kPa** for C2 tyres ([EUR-Lex UN R141](https://eur-lex.europa.eu/eli/reg/2021/1463/oj/eng), accessed 2026-12-26).

Safety classification is **QM with regulated warning lamp in typical production (G6)**; the canonical catalogue lists **ASIL-B *(illustrative pending OEM HARA)*** because `ECU-CH-TPMS` publishes tire-radius correction into the `ECU-CH-ESC` / `ECU-CH-VDC` slip and yaw models. This dossier splits the QM direct RF/warning supervision from the safety-relevant radius-correction publication, with a bounded staleness timeout and default radius factor of 1.0 on loss *(assumption)*. Hazard-derived timing here is **minutes-scale regulatory warning windows**, plus a milliseconds-to-seconds staleness bound for the radius-correction signal — not a blanket 10–20 ms chassis FTTI (G-11).

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-TPMS` — Tire Pressure Monitoring ECU | Master catalogue §3 `WEB-A16` |
| Host | `ZCU-RR` receiver and wheel-ID registry; wheel transmitters inside tyres; LF wake coils and UHF RF front-end local to rear/body harness | Master catalogue §3; D2 `G2`; [web-evidence G10](../web-evidence/02-chassis-braking-dynamics.md) |
| SoC class | S32K3-class 32-bit MCU + UHF RF receiver and LF wake driver *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R24-11/R23-11: COM/CAN FD, LIN for RF receiver module I/F, E2E Profile 5 (pressure/status PDUs), Dem/Dcm, FiM, NvM, WdgM, Csm/SecOC on gateway boundary, HSM secure boot | Protocol §2; [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | QM / ASIL-B *(illustrative pending OEM HARA)*; split between QM RF/warning supervision and ASIL-B *(illustrative)* wheel-ID/radius-correction publication to `ECU-CH-ESC` / `ECU-CH-VDC`; safe state = default radius correction 1.0 + regulated tell-tale | [web-evidence G6](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), accessed 2026-12-26 |
| FTTI / cycle | **Regulatory window, not ms FTTI:** FMVSS 138 <= 20 min; UN R64 puncture/malfunction <= 10 min, diffusion <= 60 min cumulative; UN R141 <= 10 min. Wheel-ID / radius-correction staleness to ESC/VDC bounded *(illustrative 1 s publication, 5 s timeout)*; RF frame debounce 2–10 s *(illustrative)* | [eCFR 571.138](https://www.ecfr.gov/current/title-49/section-571.138), [EUR-Lex UN R64 02](https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng), [EUR-Lex UN R141](https://eur-lex.europa.eu/eli/reg/2021/1463/oj/eng), [web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| Power envelope | 12 V nominal LV supply; 9–16 V full performance *(assumption)*; cold-crank dip to 6 V *(illustrative)*; quiescent current low enough that TPMS stays alive in `OFF` mode per `REQ-CH-ENV-005` *(exact limit illustrative pending OEM spec)*; wheel transmitter battery life >= 5–10 years *(assumption)* | `REQ-CH-ENV-002`, `REQ-CH-ENV-005` |
| Thermal envelope | -40 to +125 C junction-grade semiconductor *(assumption)*; wheel transmitters rated for -40 to +125 C ambient *(illustrative)*; RF threshold compensation over temperature | `REQ-CH-ENV-004` |
| Compute / memory budget | ~3–6 % CPU, 128–256 KB Flash, 32–64 KB RAM, 8 KB NvM wheel-ID registry and dual-market calibration *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001`: regional RF band 315/433 MHz and EV-specific wheel-load pressure map *(assumption)*; `VAR-PSUV-001`: auto-location plus winter/wheel-set relearn profiles; `VAR-CVAN-001`: Load Range C/D/E MAP table 200/240 kPa per FMVSS 138 and C2 220 kPa per UN R141; stowed spare policy per market | [eCFR 571.138](https://www.ecfr.gov/current/title-49/section-571.138), [EUR-Lex UN R141](https://eur-lex.europa.eu/eli/reg/2021/1463/oj/eng), [web-evidence G10](../web-evidence/02-chassis-braking-dynamics.md) |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-TPMS` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-safe actuator loop | **FAIL — no braking/steering closed loop** | No safety-island placement required; no actuator command authority |
| `G2` | Regional rear I/O, RF receiver aggregation, local bus | **PASS — hosting gate** | Host receiver/registry in `ZCU-RR`; wheel transmitters stay local to wheels |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration | Delegated | Cluster gateway displays tell-tale; `ECU-SY-VHM` gates updates |
| `G4` | Safety redundancy / variant portability | Conditional | MPU/coexistence evidence if radius-correction path is claimed ASIL-B; default radius 1.0 on timeout |
| `G5` | Certified legacy algorithm reuse | Conditional | Auto-location and relearn algorithms may be reused as SEooC with FFI evidence |

```mermaid
flowchart TD
  START["Candidate function TPMS pressure monitoring"] --> G1{"G1 ASIL D sub 20 ms loop"}
  G1 -->|"YES"| ISLAND["SAFETY ISLAND not required"]
  G1 -->|"NO"| G2{"G2 rear regional RF I O"}
  G2 -->|"YES"| ZRR["Host receiver in ZCU RR"]
  G2 -->|"NO"| EDGE["Dedicated TPMS ECU"]
  ZRR --> G3{"G3 display and OTA delegation"}
  EDGE --> G3
  G3 -->|"YES"| GATE["Cluster tell tale and VHM update gate"]
  GATE --> G4{"G4 radius correction ASIL B FFI"}
  G4 -->|"YES"| PART["MPU partition plus default radius 1.0 on timeout"]
  G4 -->|"NO"| QM["QM warning only no radius correction"]
  PART --> G5{"G5 SEooC relearn reuse"}
  QM --> G5
  G5 -->|"YES"| REUSE["Reuse certified relearn with FFI evidence"]
  G5 -->|"NO"| KEEP["Keep ECU CH TPMS ZCU RR"]
```

```mermaid
flowchart LR
  subgraph WHEELS["Wheel mounted transmitters"]
    TX1["FL pressure temp RF ID"]
    TX2["FR pressure temp RF ID"]
    TX3["RL pressure temp RF ID"]
    TX4["RR pressure temp RF ID"]
    LF["LF wake coils"]
  end
  subgraph ECU["ECU CH TPMS ZCU RR"]
    RF["SWC CH TPMS RF"]
    PRES["SWC CH TPMS PRES"]
    BATT["SWC CH TPMS BATT"]
    REL["SWC CH TPMS RELEARN"]
    DIA["Interface and diagnostics adapter"]
  end
  subgraph CONSUMERS["Vehicle consumers"]
    CLUS["Cluster low pressure and malfunction tell tale"]
    ESC["ECU CH ESC and VDC radius correction"]
    DIAG["Workshop UDS 0x31 and DID"]
  end
  LF --> TX1
  LF --> TX2
  LF --> TX3
  LF --> TX4
  TX1 -->|"UHF RF 315 or 433 MHz variant"| RF
  TX2 --> RF
  TX3 --> RF
  TX4 --> RF
  RF -->|"Counter CRC and wheel ID"| PRES
  RF --> BATT
  RF --> REL
  PRES -->|"Warning window state"| DIA
  BATT -->|"Battery and RF health"| DIA
  REL -->|"Wheel ID registry and radius factor"| ESC
  DIA --> CLUS
  DIA --> DIAG
```

---
