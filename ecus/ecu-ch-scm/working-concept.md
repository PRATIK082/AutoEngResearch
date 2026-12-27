# ECU-CH-SCM Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-scm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-scm.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-CH-SCM` is the `ZCU-RL` air-suspension supply and ride-height controller. It monitors compressor current and temperature, reservoir/tank pressure, four corner height sensors and valve-block states; commands compressor, tank solenoid and corner air-spring valves over LIN/CAN FD; and serves height set-points from the driver ride-height switch, speed/load conditions and `ECU-CH-ASUS` / `ECU-CH-CDC` coordination. On fault it holds tank pressure and the current corner ride heights, inhibits further valve actuation and reports a yellow suspension warning. Catalogue `ASIL-B` is *(illustrative)* pending OEM HARA: web-evidence G6 flags that active chassis actuators (48 V systems delivering up to 1,400 Nm roll torque and > 1.5 kW peak per axle) can create yaw/loss-of-control hazards under UN R79 Annex 4 Auxiliary Steering Equipment failure tests, so ASIL-B must not be treated as settled.

**Working concept in one paragraph.** After secure boot and signed calibration binding, `SWC-CH-SCM-DIA` validates CAN FD E2E Profile 5 and LIN 2.2A diagnostics. `SWC-CH-SCM-SUPPLY` manages the compressor, dryer and tank-pressure hysteresis with thermal and current protection; `SWC-CH-SCM-LEVEL` reads four corner heights, detects implausible sensor or vehicle-load changes and computes a safe height target; `SWC-CH-SCM-VALVE` drives the valve block with current feedback, end-position confirmation and a mutual-exclusion lockout so fill and dump valves are never simultaneously energised. Under `VAR-CEV-001`/`VAR-CVAN-001`, `SCM`, `ASUS` and `CDC` may share one suspension controller hardware package (D2 G1 packaging consolidation note), with `ECU-CH-SCM` retaining its own functional ID, DTC ownership, safety requirements and `Implements` traces.

### 1.1 Placement gate G1–G5 decision

| Gate | Criterion ([D2 domain §1.2](../domains/02-chassis-braking-dynamics.md)) | Assessment for `ECU-CH-SCM` | Placement consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI under 20 ms, fail-safe actuator loop | **Not triggered** for core height/compressor loop (50 ms *(illustrative)*); ASIL-B *(illustrative)* pending HARA (G6) | No hard requirement for separate `SAFETY-ISLAND` for height control; if HARA raises to ASIL-D, re-evaluate FFI |
| `G2` | Regional high-count I/O, local power switching | **PASS — binding.** Four height sensors, valve block, compressor relay/H-bridge and 48 V/12 V rails are axle/regional I/O | Host on `ZCU-RL` with hardware-isolated power partition and separate 12 V logic / 48 V load rails |
| `G3` | Cross-zone fusion, ADAS optimisation, OTA orchestration | Advisory only | `HPC-CENTRAL` / `ECU-CH-VDC` may request ride-height mode over SOME/IP advisory channel; SCM owns final valve safety gate |
| `G4` | Safety redundancy / variant portability | Conditional (D2 G13) | Verify common-cause 12 V eFuse independence from `PWR-LV-CRITICAL` braking/steering supplies; no shared eFuse with braking fallback |
| `G5` | Certified legacy algorithm reuse | Conditional | `ASUS` + `SCM` + `CDC` may share one suspension controller in `VAR-PSUV-001` / `VAR-CVAN-001` while keeping functional IDs |

```mermaid
flowchart TD
  START["Candidate function SCM ride height"] --> G1{"G1 ASIL D or FTTI under 20 ms"}
  G1 -->|"YES"| ISLAND["Reevaluate SAFETY ISLAND and FFI"]
  G1 -->|"NO"| G2{"G2 regional high count I O"}
  G2 -->|"YES"| ZCU["Host in ZCU RL regional controller"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC advisory mode only"]
  ZCU --> G4{"G4 supply independence and variant portability"}
  G4 -->|"YES"| ISO["Separate 12 V logic and 48 V load rails"]
  G4 -->|"NO"| DED["Regional ZCU partition"]
  ISO --> G5{"G5 suspension controller sharing"}
  DED --> G5
  G5 -->|"YES"| MERGE["Share with ASUS and CDC keeping SCM traces"]
  G5 -->|"NO"| KEEP["Keep standalone SCM functional ID"]
```

### 1.2 Host, SoC class, stack, envelopes and variants

| Attribute | Value | Basis |
|---|---|---|
| Host | `ZCU-RL`, rear-left zonal controller with local 48 V actuator power stage and 12 V logic supply; axle-local valve/compressor drive | Master catalogue §3 `WEB-A6`; D2 `G2`; D2 web-evidence G13 |
| SoC class | `S32K3`-class automotive MCU with lockstep option, MPU, HSM *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R26-11/R24-11: CAN FD chassis bus with E2E Profile 5 (3-byte overhead), LIN 2.2A for height sensors/valve diagnostics, UDS ISO 14229-1 on DoCAN/DoIP, Dem/Dcm/FiM/NvM/WdgM, Csm/SecOC for authenticated ride-height calibration | [AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | ASIL-B *(illustrative pending OEM HARA)*; safety goal `SG-CH-SCM-001` (prevent unintended ride-height change or tank overpressure causing loss of stability) — must be re-derived under D2 G6 | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26; D2 `REQ-CH-SAF-002` |
| FTTI / cycle | 50 ms height/valve task *(illustrative)*; fault reaction <= 100 ms *(illustrative)*; any ASIL-D upgrade requires per-goal FDTI/FRTI per D2 G11 | D2 §6 `ECU-CH-SCM` |
| Power / thermal | 12 V Terminal 30 logic, 9–16 V functional *(assumption)*, 48 V Terminal 40 compressor/valve power with > 1.5 kW peak/axle class ([D2 web-evidence §3](../web-evidence/02-chassis-braking-dynamics.md)), ISO 16750-2 / LV 124 transient survival, UN R10 EMC; -40 to +85 C ambient *(illustrative)* | D2 web-evidence G13, `[R25]` |
| Compute / memory | <= 30 percent CPU at 50 ms *(illustrative)*; 1–2 MB Flash, 128–256 KB RAM, 32 KB NvM/DTC *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001`: low-height aero mode with `ECU-CH-VDC` speed envelope; `VAR-PSUV-001`: shared suspension controller with `ASUS`/`CDC`; `VAR-CVAN-001`: load-adaptive commercial ride height and air-dryer service intervals | D2 §6 packaging consolidation note |

```mermaid
flowchart LR
  subgraph SW["Driver and supervisory inputs"]
    SWT["Ride height switch"]
    VDC["ECU CH VDC speed and stability envelope"]
    HPC["HPC CENTRAL advisory mode"]
  end
  subgraph SCM["ECU CH SCM in ZCU RL"]
    DIA["SWC CH SCM DIA"]
    SUP["SWC CH SCM SUPPLY"]
    LVL["SWC CH SCM LEVEL"]
    VLV["SWC CH SCM VALVE"]
  end
  subgraph HW["Air suspension hardware"]
    H1["4 corner height sensors LIN"]
    CMP["Compressor and dryer"]
    TANK["Tank pressure and temperature sensor"]
    VB["Valve block fill and dump solenoids"]
    SPR["4 air springs"]
  end
  SWT -->|"LIN or CAN FD E2E P05"| DIA
  VDC -->|"CAN FD E2E P05"| DIA
  HPC -->|"SOME IP advisory non closed loop"| DIA
  DIA --> LVL
  DIA --> SUP
  H1 -->|"LIN 2.2A"| DIA
  TANK -->|"ADC and LIN"| SUP
  CMP -->|"Current and temperature feedback"| SUP
  LVL -->|"Height target and plausibility"| VLV
  SUP -->|"Tank pressure available"| VLV
  VLV -->|"Mutually exclusive valve drives"| VB
  VB --> SPR
  SPR --> H1
  VLV -->|"Valve state and DTC"| DIA
```

---
