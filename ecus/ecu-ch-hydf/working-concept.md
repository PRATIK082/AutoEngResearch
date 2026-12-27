# ECU-CH-HYDF Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-hydf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-hydf.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-CH-HYDF` is the dedicated **hydraulic-fallback and ETBS electrical energy-reserve controller** for D2 brake-by-wire variants in which the service-brake actuator and its energy reserve depend on electrical storage. It is neither a duplicate of [ECU-CH-BBW](./ecu-ch-bbw.md) (primary service braking, pedal feel, regen/friction blending) nor a mirror of [ECU-CH-BBW-RED](./ecu-ch-bbw-red.md) (independent clamp backup path). It owns two coupled obligations that the 153-entry catalogue under-specified in D2 gaps G2/G3 ([web-evidence G2/G3](../web-evidence/02-chassis-braking-dynamics.md); [discovery §3](../audits/missing-ecu-discovery.md)):

1. **Hydraulic fallback on total electrical loss** — isolate the electronic booster/pedal simulator and open the direct driver-pedal-to-wheel-cylinder hydraulic path so that mechanical/hydraulic braking remains available without ECU power [R8][R9].
2. **UN R13-H 02 series ETBS energy management** — monitor electrical storage with an **Energy Management System (EMS)**, assure **eight full brake applications followed by a ninth achieving secondary braking**, assert a **red warning** when service braking is no longer ensured by at least two independent circuits, assert an **acoustic signal no later than 60 s** after red, and execute a **Low Energy Emergency Function** progressively reducing speed to **at most 20 km/h within 60 s** after the acoustic signal [R1][R2][R3]. Endurance test conditions from R13-H amendment 6 are `<= 8.0 m/s²` demand, `>= 8.0 s` per actuation and `>= 5.0 s` interval [R4]; secondary braking is `>= 2.44 m/s²` and Type-0 is `6.43 m/s²` with worst-axle response `<= 0.6 s` [R5].

**Working concept in one sentence:** measure reserve and hydraulic circuit state on independent channels -> preserve direct hydraulic fallback on electrical loss -> count the 8+1 actuation envelope -> drive the yellow/red/acoustic/emergency warning ladder inside the FTTI -> fail-silent to the mechanical pedal-to-hydraulic path and request `SAFE_STOP` with `ECU-CH-EPB` hold and drive-away inhibit. All closed-loop safety timing is local to `SAFETY-ISLAND`; no `ZCU-*` or `HPC-*` scheduler participates in the fallback or emergency deceleration loop.

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-CH-HYDF` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D, hazard-derived FTTI, fail-safe hydraulic actuator loop | **PASS — decisive.** Direct hydraulic isolation valve and reserve monitoring local to `SAFETY-ISLAND`; independent supply and CAN FD safety bus | No Ethernet/ZCU dependency in the emergency or fallback closed loop [R6] |
| `G2` | Regional I/O, high channel count, local power switching → `ZCU` | **Not applicable.** Single hydraulic fallback unit plus reserve supervisory channel | Zonal hosting rejected by `G1` and supply independence |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration → `HPC` | **Boundary only.** `ECU-CH-VDC` may issue ADS/MRM deceleration within `<= 4.0 m/s²` aim [R12]; `ECU-CH-HYDF` owns final EMS ladder and fallback hydraulics | MRM command passes through `ECU-CH-VDC` authority gate and authenticated channel |
| `G4` | Safety redundancy requiring shared/isolated capacity | **PASS — conditional.** Separate eFuse, independent reserve storage, independent clock/reset and independent sensor reference from `ECU-CH-BBW`; `B(D)+B(D)` only after ISO 26262-9:2018 Clause 7 DFA [R6] | Safety goal never decomposed; integration verification remains ASIL D |
| `G5` | Legacy certified black-box supplier algorithm | **Optional.** Certified hydraulic-fallback valve map or supplier EMS estimator may be reused as SEooC behind a secured gateway | Requires assumptions-of-use and integration DFA at original ASIL [R6] |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `SAFETY-ISLAND`, mechanically integrated with the hydraulic fallback / booster unit but on a distinct supply feed and safety CAN FD channel | Discovery §2 row 5; D2 `G1`, `G4` |
| SoC class | AURIX TC3x-class 32-bit lockstep safety MCU, independent oscillator, hardware safety monitor, HSM, redundant ADC and high-side valve drivers *(illustrative selection)* | *(illustrative)* |
| Software stack | AUTOSAR CP R26-11/R24-11: `RTE`, `E2E` Library P05/P04, `SecOC`, `Com`, `CanIf`, `Dem`, `Dcm`, `WdgM`, `FiM`, `NvM`, `Csm` | [R7]; protocol §2 |
| External interfaces | Independent CAN FD safety bus; 100/1000BASE-T1 diagnostic link via `ECU-NW-DIAG` gateway (DoIP); direct battery feed `PWR-LV-BACKUP`; dual pedal-pressure sensors (PSI5 or redundant analog); hydraulic isolation/backup valves; reserve voltage/current/temperature sense; red tell-tale and acoustic driver | Catalogue D2 patterns; [R1][R7] |
| Supply voltage | 9–16 V nominal independent LV critical feed with separate eFuse and reverse-battery protection; cold-crank ride-through | *(assumption)* — pending OEM load profile and DFA |
| Electrical energy reserve | Dedicated storage sized for R13-H 02 ETBS: 8 full applications (`>= 8.0 s`, `>= 5.0 s` interval, `<= 8.0 m/s²` demand) then ninth secondary braking `>= 2.44 m/s²`; supply endurance 20 actuations *(illustrative capacity margin)* | [R1][R4][R5] (normative 8+1); 20 *(illustrative)* |
| Peak / quiescent power | Fallback valve and hydraulic pump class `<= 450 W` mechanical equivalent *(illustrative)*; ECU quiescent `< 2 mA` *(illustrative)* | *(illustrative)* |
| Thermal envelope | Ambient -40 to +85 °C *(assumption)*; junction -40 to +125 °C with derate above +105 °C *(assumption)*; derate must preserve ninth-actuation reserve capability | *(assumption)* — pending dyno calibration + [R1] |
| EMC / environmental | UN R10 EMC, ISO 16750-2:2023 load dump and ISO 7637-2 transients, LV 124 stress; no unintended valve switching during conducted transient test | [R14]; *(test limits not reproduced here)* |
| FTTI budget | Electronic EMS/fallback supervision FTTI 20 ms *(illustrative)*; separate emergency-operation tolerance time interval for supply-dependent brake-by-wire per ISO 26262-4:2018 6.4.2 NOTE 3 [R6]; hydraulic pressure build dominates real stopping distance and is bounded by `<= 0.6 s` worst axle [R5] | 20 ms *(illustrative)*; [R5][R6] |

### 1.4 Variant applicability

| Variant | Applicability | Configuration / calibration delta |
|---|---|---|
| `VAR-CEV-001` (CEV) | Hydraulic-fallback BBW plus full ETBS EMS and red/acoustic/emergency ladder; regen-loss reserve replenishment supervisor | Enable `CH_HYDF_EmergencyDecel`; 8+1 reserve sized [R1][R4]; acoustic `<= 60 s` after red [R1] |
| `VAR-PSUV-001` (PSUV) | Higher gross vehicle mass reserve and accumulator pre-charge map; same regulatory warning ladder | Mass-scaled reserve estimator via variant DID; red/acoustic/emergency timings unchanged [R1] |
| `VAR-CVAN-001` (CVAN) | First-generation hydraulic-fallback emphasis: driver braking preserved on total electrical loss; EMS active only where ETBS service braking depends on electrical storage [R8][R9] | Direct hydraulic valve default fail-open; electronic emergency function gated by ETBS applicability bit; MRM lane-change support inhibited [R12] |

Variant selection is read at `LV_INIT` from a signed `NvM` block plus hard-strapped board ID; CRC mismatch sets `C1A07` *(illustrative)* and inhibits electronic fallback release while leaving the direct hydraulic pedal path intact.

### 1.5 Functional block architecture

```mermaid
flowchart LR
  PED["ECU-CH-PED dual pedal demand"]
  PRI["ECU-CH-BBW primary booster"]
  VDC["ECU-CH-VDC authority arbiter"]
  HYD["ECU-CH-HYDF safety island"]
  EMS["SWC-CH-HYDF-EMS energy management"]
  RES["Independent electrical energy reserve"]
  VAL["Hydraulic isolation and fallback valves"]
  WHL["Wheel cylinders and direct pedal path"]
  EPB["ECU-CH-EPB standstill hold"]
  DRV["Red tell-tale and acoustic driver"]
  PED -- "E2E P05 mirror" --> HYD
  PRI -- "Health and pressure on separate CAN FD" --> HYD
  VDC -- "Secondary and MRM demand P04 SecOC" --> HYD
  RES --> HYD
  HYD --> EMS
  EMS --> DRV
  HYD --> VAL
  VAL --> WHL
  WHL --> EPB
  HYD -- "Fallback and EMS status" --> VDC
```

### 1.6 Power and hydraulic redundancy topology

```mermaid
flowchart TD
  BAT["Direct battery feed PWR-LV-BACKUP"]
  EF1["Independent eFuse A and reverse protection"]
  EF2["Separate eFuse B for primary BBW"]
  RES["Dedicated energy reserve storage"]
  MON["Dual channel reserve voltage current temperature sensing"]
  ISO["Normally open isolation valves"]
  FO["Normally open direct hydraulic fallback path"]
  MC["Master cylinder and pedal simulator"]
  WC["Four wheel cylinders"]
  BAT --> EF1
  BAT --> EF2
  EF1 --> RES
  RES --> MON
  MON --> EMS
  EMS --> ISO
  EMS --> FO
  MC -- "Driver pedal force without ECU power" --> FO
  FO --> WC
  ISO -- "Releases electronic booster when open" --> WC
  EF2 --> PRI
  PRI -- "Service pressure when healthy" --> WC
```

---
