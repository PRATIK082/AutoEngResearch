# ECU-CH-SRS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-srs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-srs.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-SRS` is the ASIL-D airbag control module (ACM) that detects severe collisions, discriminates deployable from non-deployable events, and fires irreversible restraint loops (frontal multi-stage airbags, side/curtain airbags and belt pretensioners) while writing tamper-evident crash data to `ECU-SY-EDR`. Production ACUs are **single self-contained safety islands with a main microcontroller plus a redundant safety microcontroller**, internal accelerometers cross-checked against distributed satellite accelerometers over **PSI5**, an independent safing sensor gate, dual firing capacitors providing typically **100–200 ms** of autarkic operation if battery power is severed early in a crash, and **AND-gated firing decisions** from both controllers ([D2 web evidence §1.5 `[R26]`](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). Public airbag IC documentation confirms two fully isolated deployment voltage regulators with nominal **18 V** deployment voltage, external safing FETs and **PSI5 v2.3** satellite interfaces.

EDR timing is fixed by **49 CFR 563.5** and **49 CFR 563.8**: `time zero` is the first of wake-up algorithm activation, a longitudinal cumulative delta-V over **0.8 km/h (0.5 mph) within 20 ms** (or lateral over 0.8 km/h within 5 ms where lateral delta-V is recorded), or deployment of a non-reversible restraint; `trigger threshold` is **8 km/h within 150 ms** longitudinal (or either axis where lateral delta-V is recorded); longitudinal delta-V is recorded **0–250 ms or 0 to End-of-Event + 30 ms, whichever is shorter, at 100 samples/s**; and deployment time, time to first stage, time to nth stage, pretensioner and side/curtain deployment must be reported over **0–250 ms with +/-2 ms accuracy and 1 ms resolution** ([eCFR 49 CFR 563.5](https://www.ecfr.gov/current/title-49/section-563.5), [eCFR 49 CFR 563.8](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.8), accessed 2026-12-26). On crash confirmation the ACU also requests **post-crash high-voltage disconnect and service isolation** via `ECU-EN-PWR` under **UN R100 Rev.3** electric powertrain safety (D2 gap `G12`), while preserving 12 V hold for restraint diagnostics and post-crash brake/steering availability *(assumption)*.

**Working concept in one sentence:** acquire internal and PSI5 satellite acceleration -> establish 49 CFR 563.5 time zero and delta-V -> run dual-microcontroller crash discrimination with an independent safing sensor AND gate -> fire squibs from autarkic capacitors only when both controllers agree -> latch EDR deployment time (0–250 ms, +/-2 ms, 1 ms), request post-crash HV isolation and pyro diagnostic lockout.

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-SRS` — Airbag Control Module / ACM / SRS | Master catalogue §3 `USER-14` |
| Host | `SAFETY-ISLAND` — sealed ASIL-D ACM centrally mounted in the tunnel / under-console, with internal accelerometers and local firing capacitors | Master catalogue §3; D2 `G1`, `G7` |
| SoC class | AURIX TC3x-class dual-core lockstep safety MCU plus independent safety microcontroller, HSM, PSI5 peripheral, squib driver ASIC with safing FETs *(illustrative selection, not a mandated part)* | Master catalogue §3; `[R26]`/`[R27]` |
| Stack | AUTOSAR CP R24-11/R23-11: OSEK/AUTOSAR OS, COM/CAN FD, E2E Profile 5 (crash status / HV request), Dem/Dcm/FiM/NvM/WdgM/Csm/SecOC, HSM secure boot, PSI5 driver | Protocol §2; [AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | `SG-CH-03`: prevent unintended restraint deployment; `SG-CH-04`: prevent failure to deploy in a deployable crash *(OEM HARA pending)*. ASIL-D probabilistic target **10^-8 /h** for unintended deployment (public model-checking study); hardware reference targets SPFM >= 99 %, LFM >= 90 %, PMHF < 10 FIT | `[R26]`; [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26; `REQ-CH-SAF-003` |
| FTTI / cycle | Crash sensing **10–15 ms**, inflator signal **2–3 ms**, bag inflation about **30 ms** (sourced NASA assessment `[R28]`); 10 ms `OFF`/wake-up monitoring cycle *(illustrative)*; time zero and deployment time resolved to **1 ms** (sourced 49 CFR 563.8) | `[R28]`; [eCFR 49 CFR 563.8](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.8), accessed 2026-12-26 |
| Power envelope | 12 V nominal LV supply; 9–16 V full performance *(assumption)*; ISO 16750 / LV 124 load dump and cold-crank survival while capacitor reserve provides **100–200 ms** autarkic deployment rail *(sourced range)*; deployment nominal **18 V**; quiescent current in `OFF` mode *(exact limit illustrative)* | `REQ-CH-ENV-002`, `REQ-CH-ENV-005`; `[R26]` |
| Thermal envelope | -40 to +125 C junction-grade *(assumption)*; -40 to +85 C operating ambient *(assumption)*; capacitor ESR and squib resistance calibrated over temperature | `REQ-CH-ENV-005` |
| Compute / memory budget | Dual core + safety core lockstep, 1–2 MB Flash, 128–256 KB RAM, 64 KB NvM for EDR crash records and calibration *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001` (BEV): crash-confirmed HV disconnect request to `ECU-EN-PWR` and D1 HV safety, with post-crash 12 V restraint hold; `VAR-PSUV-001` (premium SDV/ADS): crash signal to `ECU-CH-CA` / `ECU-CH-VDC` for MRM cancellation and post-crash standstill hold; `VAR-CVAN-001` (commercial van): variant-coded squib loop count and seating/occupancy matrix. `ECU-CH-CRASH` satellite interface and `ECU-CH-PED-PROT` hood pyro are modelled as ACU-bound channels rather than ZCU partitions (D2 gap `G7`) | `REQ-CH-VAR-001..004`; D2 web evidence `G7`, `G12`, `G14` |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-SRS` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, millisecond FTTI, irreversible pyrotechnic actuation | **PASS — binding** | Retain `SAFETY-ISLAND` / `EDGE`; all squib and safing FETs stay inside ACU boundary |
| `G2` | Regional I/O, high channel count, local power switching | Not primary (PSI5 satellites and squib loops are restraint-local) | PSI5 transceivers, capacitors and firing drivers remain on ACU |
| `G3` | Cross-zone fusion, ADAS optimisation, OTA orchestration | Delegated | Crash status broadcast to `ECU-CH-CA` / `ECU-CH-VDC` / `ECU-EN-PWR`; no fire decision off-board |
| `G4` | Safety redundancy / variant portability | Binding | Dual-microcontroller AND gate, independent safing sensor, dual isolated 18 V deployment rails |
| `G5` | Certified legacy algorithm reuse | Conditional | Reuse certified crash-discriminator library only with signed variant binding and EDR trace preservation |

```mermaid
flowchart TD
  START["Candidate function restraint crash sensing and firing"] --> G1{"G1 ASIL D or millisecond FTTI"}
  G1 -->|"YES"| ISLAND["Retain SAFETY ISLAND ECU CH SRS"]
  G1 -->|"NO"| G2{"G2 regional high count I O"}
  G2 -->|"YES"| ZCU["Host in ZCU partition"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC ADAS planning only"]
  ISLAND --> G4{"G4 dual microcontroller AND gate and safing"}
  G4 -->|"YES"| DUAL["Add independent safety MCU safing FETs and capacitor reserve"]
  G4 -->|"NO"| REJECT["Reject pyro hosting outside isolated island"]
  DUAL --> G5{"G5 certified discriminator reuse"}
  REJECT --> G5
  G5 -->|"YES"| SIGNED["Signed variant binding and EDR trace preservation"]
  G5 -->|"NO"| KEEP["Keep ECU CH SRS functional ID"]
```

```mermaid
flowchart LR
  subgraph SENS["Internal and satellite sensing"]
    INT["Internal longitudinal lateral and vertical accelerometers"]
    SAT["PSI5 v2.3 satellite accelerometers and pressure sensors"]
    SAFE["Independent safing sensor"]
    OCC["Occupancy and seat belt status"]
  end
  subgraph ECU["ECU CH SRS ASIL D DUAL MCU SAFETY ISLAND"]
    ACC["SWC CH SRS ACC"]
    CRASH["SWC CH SRS CRASH"]
    SAFING["SWC CH SRS SAFING"]
    SQUIB["SWC CH SRS SQUIB"]
    EDR["Tamper evident EDR record"]
  end
  subgraph ACT["Irreversible outputs and post crash interfaces"]
    CAP["Dual firing capacitors 100 to 200 ms"]
    FET["Safing FETs and squib drivers nominal 18 V"]
    PYRO["Airbag stages belt tensioners and hood pyro"]
    PWR["ECU EN PWR HV disconnect and service isolation"]
    VDC["ECU CH VDC post crash hold and MRM cancel"]
  end
  INT --> ACC
  SAT -->|"2 wire 125 kbps Manchester current modulation"| ACC
  SAFE --> SAFING
  OCC --> CRASH
  ACC --> CRASH
  CRASH --> SAFING
  SAFING --> SQUIB
  CAP --> FET
  SQUIB -->|"Dual MCU AND gate"| FET
  FET --> PYRO
  PYRO --> EDR
  CRASH -->|"E2E P05 crash confirmed"| PWR
  CRASH -->|"E2E P05 crash status"| VDC
```

```mermaid
flowchart LR
  subgraph SUPPLY["Restraint power topology"]
    BAT["12 V battery and LV critical rail"]
    DC1["Isolated deployment regulator A"]
    DC2["Isolated deployment regulator B"]
    CAP1["Firing capacitor bank A"]
    CAP2["Firing capacitor bank B"]
    MON["Capacitor voltage and ESR monitor"]
  end
  subgraph FIRE["Guarded firing path"]
    M1["Main microcontroller crash decision"]
    M2["Safety microcontroller safing decision"]
    AND["Hardware AND gate and external safing FET"]
    SQ["Squib loops with resistance supervision"]
  end
  BAT --> DC1
  BAT --> DC2
  DC1 --> CAP1
  DC2 --> CAP2
  CAP1 --> AND
  CAP2 --> AND
  M1 --> AND
  M2 --> AND
  AND --> SQ
  MON --> M2
  MON --> SQ
```

---
