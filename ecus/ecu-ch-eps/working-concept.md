# ECU-CH-EPS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-eps.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-eps.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-CH-EPS` is the dedicated safety-island electric power steering controller. It converts driver column torque and steering-angle measurements, plus bounded lateral-assist requests from ADAS/lane-keeping functions, into a three-phase permanent-magnet motor torque command through a monitored inverter. The mechanical steering column and rack remain the primary torque path: on any detected safety-relevant fault the ECU performs a controlled **assist fade-out** rather than an abrupt torque step, leaving the driver with a purely mechanical linkage and a red or yellow warning in accordance with UN R79 paragraphs 5.3.1.3, 5.3.2.1, 5.4.1.1 and 5.4.2.1 ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26).

Four cooperating AUTOSAR Classic Platform software components implement the item:

| SWC ID | Role | ASIL target *(illustrative pending OEM HARA)* |
|---|---|---|
| `SWC-CH-EPS-TORQ` | Dual angle / torque sensor plausibility and redundancy | ASIL D |
| `SWC-CH-EPS-ASSIST` | Steering-assist torque control, return-to-centre, damping | ASIL D |
| `SWC-CH-EPS-MCTR` | Motor current control, inverter safing, thermal protection | ASIL D |
| `SWC-CH-EPS-ADAS` | LKA / ADAS torque arbitration, E2E / SecOC and diagnostics | ASIL D *(candidate `B(D)+B(D)` pending DFA)* |

The baseline safety goal for unintended steering assist is ASIL D: a published column-drive EPS HARA rates "Unintended Steering Assist" as ASIL D and uses fault testing to define the fault-tolerant time interval ([IEEE SysCon 2013](https://doi.org/10.1109/syscon.2013.6549952), accessed 2026-12-26). A public generic steer-by-wire functional safety assessment likewise assigns ASIL D to unintended self-steering, insufficient lateral motion, loss of lateral motion control and intermittent response to driver input, deriving 81 functional safety requirements and 145 candidate DTCs ([NHTSA DOT HS 812 576](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf), accessed 2026-12-26).

### 1.2 Placement gates G1–G5

| Gate | Question | Decision for `ECU-CH-EPS` | Evidence / consequence |
|---|---|---|---|
| `G1` | Safety-critical closed loop with shortest vehicle FTTI? | **Pass — retain EDGE-LOCAL / `SAFETY-ISLAND`** | Unintended assist is ASIL D with a fault-tolerant interval in the tens of milliseconds *(illustrative)*; no HPC or zone gateway in the torque loop ([IEEE SysCon 2013](https://doi.org/10.1109/syscon.2013.6549952), accessed 2026-12-26). |
| `G2` | Can the function migrate into a ZCU? | **Fail for primary path** | ZCU hosting would require certifying shared compute to ASIL D or a hardware-isolated ASIL-D partition plus independent power/clock; the catalogue retains `EDGE` ([master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), accessed 2026-12-26). |
| `G3` | Does the function need high-performance ADAS compute? | **Fail — no perception on this ECU** | Lane/trajectory perception stays on `ECU-AD-LKA` / `ECU-CH-CA` in `HPC-ADAS`; only bounded torque requests arrive on the direct safety channel. |
| `G4` | Safety redundancy or OEM variant portability requiring shared/isolated capacity? | **Pass — direct ADAS safety channel** | Baseline D2 placement notes a direct ASIL-D channel from ADAS into `EPS`, with SecOC + E2E and an independent watchdog path ([D2 §1.2](../domains/02-chassis-braking-dynamics.md), accessed 2026-12-26). |
| `G5` | Mechanical / actuator co-location and fail-safe physical path? | **Pass — column-mounted ECU** | Co-location with torque/angle sensors and the assist motor minimises analogue lead length and preserves the mechanical column fallback required by UN R79 5.3.2.1 ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26). |

```mermaid
flowchart TD
  VEH["Vehicle lateral control intent DOM SYS.1"] --> G1["G1 FTTI and ASIL D loop check"]
  G1 -->|"Short FTTI"| EDGE["SAFETY-ISLAND EDGE-LOCAL retention"]
  G1 -->|"Long FTTI"| G2["G2 ZCU migration check"]
  G2 -->|"No hardware isolation"| REJ["Reject migration"]
  G2 -->|"Isolated ASIL D partition"| ZCU["Optional ZCU co-host for non-safety assist comfort"]
  EDGE --> G3["G3 High-performance perception needed"]
  G3 -->|"No"| G4["G4 Direct ADAS safety channel and variant portability"]
  G4 -->|"VAR-PSUV-001"| DIRECT["Direct ASIL D ADAS torque channel"]
  G4 -->|"VAR-CEV-001"| MANUAL["Driver assist only no ADAS channel"]
  DIRECT --> G5["G5 Actuator and mechanical fallback co-location"]
  MANUAL --> G5
  G5 --> ECU["ECU-CH-EPS column mounted"]
  ECU --> SAFE["Assist fade-out mechanical linkage retained"]
```

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Baseline value | Qualification |
|---|---|---|
| Host | `SAFETY-ISLAND`, column-mounted `EDGE-LOCAL` | [master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), accessed 2026-12-26 |
| SoC class | AURIX TC4x-class dual-core lockstep safety MCU with hardware safety monitor and HSM *(illustrative selection)* | [master catalogue §1](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), accessed 2026-12-26 |
| Stack | AUTOSAR CP R24-11, CAN FD, direct ADAS safety channel, E2E Library / E2E Transformer, SecOC, UDS ISO 14229-1, SecAccess `0x29`, DoIP gateway *(illustrative configuration)* | [AUTOSAR CP SWS E2ELibrary](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), [AUTOSAR CP SWS SecOC](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26 |
| Safety target | ASIL D; FTTI <= 20 ms *(illustrative)*; safe state = controlled assist fade-out with mechanical linkage retained | [IEEE SysCon 2013](https://doi.org/10.1109/syscon.2013.6549952), accessed 2026-12-26; *(illustrative FTTI)* |
| Electrical | 12 V nominal; operating 9–16 V *(illustrative)*; cold-crank dip to 6 V *(illustrative)*; peak motor phase 80 A *(illustrative)*; quiescent <= 2 mA *(assumption)* | *(illustrative)* / *(assumption)* pending OEM E/E specification |
| Thermal | Ambient -40 to +85 C *(illustrative)*; inverter junction derate from 105 C and safing trip at 150 C *(illustrative)*; continuous assist derated under low voltage / high temperature *(assumption)* | *(illustrative)* / *(assumption)* |
| EMC / environment | UN R10 EMC, ISO 16750 load dump and vibration, LV 124 component tests *(assumption of applicable test profile)* | *(assumption)* pending OEM validation plan |

```mermaid
flowchart LR
  DRV["Driver hands and steering wheel"] --> COL["Mechanical column and rack"]
  TS_A["Redundant torque sensor channel A"] --> ADC["Dual ADC and sensor interface"]
  TS_B["Redundant torque sensor channel B"] --> ADC
  AN_A["Angle sensor channel A"] --> ADC
  AN_B["Angle sensor channel B"] --> ADC
  ADC --> MCU["Lockstep safety MCU AURIX TC4x class"]
  MCU --> MON["Independent hardware safety monitor and dual inverted enable"]
  MCU --> INV["Three phase MOSFET inverter and gate driver"]
  INV --> CUR["Phase current shunts and desat detection"]
  CUR --> MON
  INV --> MTR["Assist motor on column or rack"]
  MTR --> COL
  CAN["CAN FD chassis backbone"] --> COM["CAN FD transceiver and E2E SecOC"]
  DAS["Direct ADAS safety channel"] --> COM
  COM --> MCU
  SUP["12 V supply eFuse and independent monitor feed"] --> PMIC["Power supply and voltage supervision"]
  PMIC --> MCU
  PMIC --> INV
  MON --> SAFE["Safing relay and assist fade out path"]
  SAFE --> INV
  MCU --> DIAG["UDS DoIP diagnostic gateway and cluster telltale"]
```

### 1.4 Variant applicability

| Variant | Configuration | Safety / gate impact |
|---|---|---|
| `VAR-CEV-001` (cost-efficient vehicle) | Single assist map, reduced peak assist *(illustrative)*, no direct ADAS channel, no RWS coordination, CAN FD only | G1 + G5 only; ASIL D mechanical fallback retained; `SWC-CH-EPS-ADAS` compiled out or QM stub |
| `VAR-PSUV-001` (premium SDV / ADS) | Full four-SWC build, direct ASIL-D ADAS torque channel, SOTIF ODD / confidence supervision, `VDC`/`RWS` yaw coordination, dual-supply option | G1 + G4 + G5; SecOC + E2E on direct channel; DFA required before any decomposition claim |
| `VAR-CVAN-001` (commercial van) | Higher rack-load assist map, crosswind compensation, revised thermal derate curve and end-stop damping *(illustrative)* | G1 + G5; calibration set selected by variant DID `0xF190` *(illustrative)*; same ASIL D safety monitor |

---
