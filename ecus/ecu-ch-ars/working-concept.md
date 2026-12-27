# ECU-CH-ARS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ars.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ars.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-ARS` is the rear-axle active roll stabilisation function hosted in `ZCU-RR`, executing anti-roll torque commands that are strictly bounded by the `ECU-CH-VDC` stability envelope. Production active chassis is organised around a central chassis platform coordinator plus axle-local 48 V actuator controllers, not four independent ZCU-hosted roll boxes: a public NHTSA technical service bulletin describes control signals sent every **5 ms**, one axle suspension stabilisation control module per axle, a **48 V** brushless motor peaking around **2.0 kW** briefly, **12 V Terminal 30** for networking plus **48 V Terminal 40** for the power path ([NHTSA TSB MC-10172997-0001](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf), accessed 2026-12-26; [web-evidence §1.4](../web-evidence/02-chassis-braking-dynamics.md)). Public production data cited in the D2 web-evidence gives electromechanical active roll torque up to **1,200 Nm** (split stabiliser halves with three-stage planetary gearbox and few ms sensor-to-motor latency) and **1,400 Nm** for an electromechanical roll-control family, with +/-30° rotation, 4,500 Nm/s adjustment speed and > 1.5 kW peak per axle on 48 V ([web-evidence §1.4 and §3](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26).

**Working concept in one sentence:** sense roll rate, lateral acceleration and actuator angle -> estimate body roll and roll moment -> clip requested anti-roll torque to the `ECU-CH-VDC` stability envelope and 48 V/thermal budget -> drive the split rear anti-roll actuator at 5 ms -> monitor torque/angle feedback and ZCU heartbeat -> command passive-safe zero torque with passive anti-roll bar retained on any fault.

Safety classification is **ASIL-B *(illustrative, HARA pending)*** in the canonical catalogue, but D2 reality gap **G6** explicitly flags that a 48 V actuator delivering up to 1,400 Nm is subject to UN R79 Annex 4 ASE failure conditions (100 m radius at 80 km/h) and unintended roll torque can create yaw/loss-of-control; therefore the ASIL-B assignment must be re-derived by OEM HARA and is never treated as settled. FTTI is **hazard-derived** from roll-to-yaw coupling and actuator torque slew (G-11), not a blanket 50 ms budget.

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-ARS` — Active Roll Stabilization Controller | Master catalogue §3 `WEB-B` |
| Host | `ZCU-RR` axle-local rear controller receiving 5 ms commands from the central chassis platform / `ECU-CH-VDC`; 12 V Terminal 30 logic and 48 V Terminal 40 actuator power path ([NHTSA TSB](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf), accessed 2026-12-26) | Master catalogue §3; D2 `G2`; [web-evidence G6/G13](../web-evidence/02-chassis-braking-dynamics.md) |
| SoC class | S32K3-class 32-bit safety MCU with lockstep core, MPU, resolver/angle-sense interfaces and HSM *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R24-11/R23-11: OSEK/AUTOSAR OS with timing protection and MPU partition, COM/CAN FD, E2E Profile 5 (roll/torque status) and Profile 4 (VDC envelope command), Dem/Dcm, FiM, NvM, WdgM, Csm/SecOC | Protocol §2; [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | ASIL-B *(illustrative pending OEM HARA; G6 flags possible elevation to ASIL-C/D given up to 1,400 Nm)*; passive-safe zero torque on loss of authority command | [UN R79 Annex 4](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), [web-evidence G6](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| FTTI / cycle | **Hazard-derived** from roll-to-yaw perturbation and actuator torque slew *(illustrative budget to be proven by HARA/HIL, not blanket 50 ms)*; **5 ms control cycle** and "a few ms" sensor-to-motor latency sourced from [NHTSA TSB](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf) and [web-evidence §1.4](../web-evidence/02-chassis-braking-dynamics.md) | [web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-4:2018 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26 |
| Power envelope | 12 V Terminal 30 logic supply (9–16 V full performance *(assumption)*, cold-crank dip to 6 V *(illustrative)*); 48 V Terminal 40 actuator power net, motor peak around **2.0 kW** briefly and **> 1.5 kW peak per axle** cited in public data; independent eFuse such that one trip cannot disable safety-island braking or steering | [NHTSA TSB](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf), [web-evidence §1.4 and G13](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| Thermal envelope | -40 to +125 C junction-grade semiconductor *(assumption)*; -40 to +85 C operating ambient; 48 V inverter/gearbox thermal derate above 105 C board temperature *(illustrative)*; passive anti-roll bar always available | `REQ-CH-ENV-004` |
| Compute / memory budget | ~12–18 % CPU at 5 ms control cycle, 256–512 KB Flash, 64–128 KB RAM, 16 KB NvM envelope/torque calibration *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-PSUV-001` (premium SDV/ADS): full 48 V electromechanical rear active roll with `ECU-CH-VDC` envelope and SOTIF ODD gating; `VAR-CEV-001`: 12 V hydraulic/vane variant with reduced torque *(assumption)*; `VAR-CVAN-001`: passive rear anti-roll bar only via signed variant coding *(assumption)* | `REQ-CH-VAR-001..004`; [web-evidence G1/G6](../web-evidence/02-chassis-braking-dynamics.md) |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-ARS` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-safe actuator loop | Not binding at current *(illustrative)* ASIL-B, but HARA may elevate | If HARA elevates to ASIL-C/D, reparent authority gate to `SAFETY-ISLAND` `ECU-CH-VDC` and add MPU evidence |
| `G2` | Regional rear I/O, 48 V local power switching, axle-local actuator | **PASS — hosting gate** | Host in `ZCU-RR` with local 48 V inverter and axle sensor I/O |
| `G3` | Cross-zone fusion, optimisation, ADAS planning | **PASS — authority gate** | Central chassis platform / `ECU-CH-VDC` computes roll/torque envelope; ARS executes |
| `G4` | Safety redundancy / variant portability | Conditional | MPU-backed isolation from QM zonal tasks, 12 V/48 V supply FMEA and passive-safe torque zero |
| `G5` | Certified legacy algorithm reuse | Conditional | May integrate with `ASUS`/`SCM`/`CDC` in one suspension controller while preserving `ECU-CH-ARS` IDs |

```mermaid
flowchart TD
  START["Candidate function ARS rear active roll"] --> G1{"G1 ASIL D and sub 20 ms loop"}
  G1 -->|"YES"| ISLAND["Move safety gate to SAFETY ISLAND VDC"]
  G1 -->|"NO ASSUMED ASIL B"| G2{"G2 rear regional I O and 48 V"}
  G2 -->|"YES"| ZRR["Host in ZCU RR"]
  G2 -->|"NO"| EDGE["Dedicated axle ECU"]
  ZRR --> G3{"G3 central chassis envelope"}
  EDGE --> G3
  G3 -->|"YES"| ENVEL["VDC clips envelope 5 ms command"]
  G3 -->|"NO"| LOCAL["Local roll law only"]
  ENVEL --> G4{"G4 MPU isolation and 12 V 48 V FMEA"}
  LOCAL --> G4
  G4 -->|"YES"| SAFE["ZCU RR isolated partition plus passive safe zero torque"]
  G4 -->|"NO"| REP["Reparent or add hardware isolation"]
  SAFE --> G5{"G5 chassis controller integration"}
  REP --> G5
  G5 -->|"YES"| MERGE["Merge with ASUS SCM CDC keeping ARS IDs"]
  G5 -->|"NO"| KEEP["Keep ECU CH ARS in ZCU RR"]
```

```mermaid
flowchart LR
  subgraph INP["Vehicle motion and authority"]
    VDC["ECU CH VDC envelope and 5 ms torque request"]
    IMU["Roll rate and lateral accel"]
    SUS["Corner ride height and body roll"]
    PWR["12 V Terminal 30 and 48 V Terminal 40"]
  end
  subgraph ECU["ECU CH ARS ZCU RR axle controller"]
    ROLL["SWC CH ARS ROLL roll estimator"]
    TORQ["SWC CH ARS TORQ envelope clipping torque allocator"]
    ACT["SWC CH ARS ACT inverter and passive safe driver"]
    DIAG["SWC CH ARS DIAG E2E diagnostics and calibration"]
    RTE["AUTOSAR CP RTE MPU and E2E Transformer"]
  end
  subgraph ACTUATOR["Rear anti roll actuator"]
    MTR["48 V brushless motor and gearbox"]
    BAR["Split rear stabiliser halves and passive bar"]
    FB["Actuator angle and phase current"]
  end
  VDC -->|"CAN FD E2E P04"| DIAG
  IMU -->|"E2E P04"| DIAG
  SUS -->|"E2E P05"| DIAG
  PWR --> ACT
  DIAG --> RTE
  RTE --> ROLL
  RTE --> TORQ
  RTE --> DIAG
  ROLL -->|"Estimated roll angle and rate"| TORQ
  TORQ -->|"Clipped torque command"| ACT
  DIAG -->|"VDC envelope and heartbeat"| TORQ
  ACT -->|"Guarded 48 V phase duty"| MTR
  MTR --> BAR
  FB --> ACT
  FB --> ROLL
  ACT -->|"Torque actual and health"| DIAG
```

---
