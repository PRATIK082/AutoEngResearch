# ECU-CH-BBW Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-bbw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-bbw.md).

## 1. ECU Working Concept and Architecture Placement

### 1.1 Working concept

`ECU-CH-BBW` is the primary ASIL-D brake actuator controller of the D2 safety island. It converts validated driver pedal demand (`ECU-CH-PED`), vehicle-dynamics friction allocation (`ECU-CH-VDC`), and ADS/AEB deceleration requests (`ECU-CH-CA`, routed through `ECU-CH-VDC`) into closed-loop clamp force / hydraulic pressure commands for the electromechanical or electro-hydraulic brake transmission. The pedal is decoupled from the wheel circuit: a pedal-travel/force simulator generates driver feel while dual redundant demand channels cross-check plausibility before any actuation enable is asserted.

The control loop is entirely local to the safety island: sensor acquisition → E2E/SecOC verification → demand arbitration → clamp-force closed loop (position, motor current, pressure or clamp-load feedback) → actuator driver with dual-inverted enable and independent hardware watchdog → achieved-force feedback to `ECU-CH-VDC`. No zonal controller (`ZCU-*`) or central compute host (`HPC-*`) participates in the closed loop. On detection of an unrecoverable primary fault, `ECU-CH-BBW` goes **fail-silent**, de-energises its actuator enable, reports `C1A00` to `Dem`, and hands deceleration authority to `ECU-CH-BBW-RED` over an independent CAN FD safety channel. If both braking paths or the electrical energy reserve fall below the emergency threshold, the vehicle commands `SAFE_STOP` with `EPB` hold in accordance with the UN R13-H 02-series electrical-transmission-braking emergency function [R1][R2] and, for ADS-equipped variants, the UN R157 minimum risk manoeuvre (MRM) [R3].

Canonical SWCs allocated in the domain baseline: `SWC-CH-BBW-PEDREQ`, `SWC-CH-BBW-FORCE`, `SWC-CH-BBW-SWITCH`, `SWC-CH-BBW-E2E`. This dossier derives four concrete SWCs with module-level contracts, scheduling, calibration and DTC/UDS behaviour.

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-CH-BBW` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative threshold)*, fail-safe actuator loop | **PASS — decisive.** Dedicated `SAFETY-ISLAND` ECU; CAN FD safety PDUs plus redundant 100/1000BASE-T1 diagnostic/config link stay outside the closed-loop actuator path | Shortest braking FTTI must not depend on `HPC` or `ZCU` scheduling [R4] |
| `G2` | Regional I/O, high channel count, local power switching → `ZCU` | **Not applicable.** Only four wheel-corner actuator channels plus pedal/force sensing; high current is local to the brake power stage | Zonal hosting rejected per `G1` |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration → `HPC` | **Boundary only.** `ECU-CH-CA` on `HPC-ADAS` may request deceleration, but `ECU-CH-BBW` owns the final ASIL-D actuation gate | MRM requests accepted only through E2E/SecOC-protected safety channel [R3] |
| `G4` | Safety redundancy requiring shared/isolated capacity | **PASS — independent backup.** `ECU-CH-BBW-RED` has independent supply, clock, CAN FD channel and actuator path; no shared eFuse trip may remove both | `B(D)+B(D)` decomposition is conditional on DFA evidence; otherwise full ASIL D inherits [R4] |
| `G5` | Legacy certified black-box supplier algorithm | **Optional.** Certified ABS/ESC clamp-slip algorithm may be reused inside `SWC-CH-BBW-FORCE` behind a secured gateway interface | Reuse requires SEooC assumptions-of-use and integration verification at original ASIL [R4] |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `SAFETY-ISLAND`, mechanically and electrically local to brake hydraulic/electromechanical unit | Catalogue §3, `G1` |
| SoC class | AURIX TC4x dual-core lockstep safety MCU with hardware safety monitor, independent clock and HSM | Catalogue §3 *(illustrative selection, not mandated part number)* |
| Software stack | AUTOSAR Classic Platform R24-11: `RTE`, `E2E` Library P05/P04, `SecOC`, `Com`, `CanIf`/`EthIf`, `Dem`, `Dcm`, `WdgM`, `WdgIf`, `McSafe`/safety monitor, `FiM`, `NvM`, `Csm` | [R5][R6] and CP methodology *(stack selection)* |
| External interfaces | CAN FD safety PDU bus (primary + independent backup bus); redundant 100/1000BASE-T1 for diagnostics/OTA staging; PSI5 or redundant analogue pedal sensor input; 4-corner motor H-bridge / power-stage drivers; brake-fluid pressure or clamp-load sensors | Catalogue §3; [R1] |
| Supply voltage | 9–16 V nominal LV critical rail (`PWR-LV-CRITICAL`), independent eFuse from `ECU-CH-BBW-RED`; ride-through for cranking dip | *(assumption)* — pending OEM load profile |
| Electrical energy reserve | Dedicated electrical storage device sized for type-approval ETBS test: first actuation at service-braking performance, after eight full actuations (>= 8.0 s each, >= 5.0 s interval, demand <= 8.0 m/s²) the ninth must meet secondary braking | [R1][R2] (normative) |
| Peak / quiescent power | Peak actuator stage <= 450 W mechanical equivalent per booster class *(illustrative)*; ECU quiescent < 2 mA *(illustrative)*; 20 actuations in hot-performance supply test | 450 W *(illustrative)*; 20 actuations [R2]; quiescent *(illustrative)* |
| Thermal envelope | Ambient -40 to +85 °C *(assumption)*; junction -40 to +125 °C with derate above +105 °C *(assumption)*; thermal model feeds clamp-force derate and DTC `C1A04` | *(assumption)* — pending dyno calibration |
| EMC / environmental | UN R10 EMC, ISO 16750 load dump / ISO 7637-2 transients, LV 124 component requirements | Protocol §2; *(test limits not reproduced here)* |
| FTTI budget | Overall brake-demand-to-torque FTTI 20 ms *(illustrative)*; emergency-operation tolerance time interval explicitly required where safe state depends on power supply | 20 ms *(illustrative)*; ISO 26262-4:2018 6.4.2 NOTE 3 brake-by-wire supply example [R4] |

### 1.4 Variant applicability

| Variant | Applicability | Configuration / calibration delta |
|---|---|---|
| `VAR-CEV-001` (CEV) | Full BBW with high regenerative blending (up to 0.3 g class *(illustrative)*) and ADS/MRM path | Enable `CA_AEB_DecelReq`, MRM deceleration cap <= 4.0 m/s² [R3], high regen-blend map, ETBS reserve sized for 8+1 static actuations [R2] |
| `VAR-PSUV-001` (PSUV) | Full BBW, reduced regen share, higher gross vehicle mass clamp map | Clamp-force-to-deceleration feedforward scaled by mass variant DID; backup `BBW-RED` threshold unchanged |
| `VAR-CVAN-001` (CVAN) | BBW with hydraulic or integrated redundant fallback emphasis; reduced ADS authority | Primary `ECU-CH-BBW` retains ETBS reserve; MRM lane-change request inhibited; `SWC-CH-BBW-SWITCH` handover timeout shortened *(assumption)* |

Variant selection is read at `LV_INIT` from `NvM` configuration block plus hard-strapped board ID; mismatched variant CRC raises `C1A07` and blocks actuation enable.

### 1.5 Relation to `ECU-CH-BBW-RED`

`ECU-CH-BBW-RED` is the independent backup/redundancy ECU (`AURIX TC3x`, independent supply, direct battery feed, CAN FD, E2E P05 + SecOC, ASIL-D `B(D)+B(D)` candidate pending DFA). Division of labour:

- `ECU-CH-BBW` owns normal service braking, pedal-feel emulation, clamp-force regulation and regenerative friction blending.
- `ECU-CH-BBW-RED` monitors primary health (heartbeat, achieved-vs-commanded clamp deviation, supply state) and takes over independently when `SWC-CH-BBW-SWITCH` declares primary fail-silent or when the primary channel times out at the supervisor.
- **ASIL decomposition guardrail:** ISO 26262-9:2018 Table 1 permits ASIL D → `B(D)+B(D)` only for redundant *safety requirements* allocated to sufficiently independent elements; safety goals are never decomposed, homogeneous duplication alone is insufficient, and integration/verification remains at the original ASIL D [R4]. Until DFA (Clause 7) evidences independent supply, clock, bus, sensor and actuator paths, both ECUs inherit full ASIL D. Channel-selection/switching logic itself is generally excluded from decomposition [R4].

```mermaid
flowchart LR
  DRV["Driver pedal and force sensors"]
  PED["ECU-CH-PED dual demand channels"]
  ADS["ECU-CH-CA AEB and MRM planner"]
  VDC["ECU-CH-VDC friction arbiter"]
  BBW["ECU-CH-BBW primary safety island"]
  RED["ECU-CH-BBW-RED independent backup"]
  ACT["Four corner electromechanical actuators"]
  HYD["Hydraulic fallback or EPB hold"]
  RES["Electrical energy reserve ETBS"]
  DRV --> PED
  PED -- "E2E P05 dual demand" --> BBW
  ADS -- "E2E P04 plus SecOC" --> VDC
  VDC -- "Final friction allocation" --> BBW
  BBW --> ACT
  ACT --> HYD
  RES --> BBW
  RES --> RED
  BBW -- "Health and achieved clamp" --> VDC
  BBW -- "Independent status CAN FD" --> RED
  RED -- "Backup clamp path G4" --> ACT
  RED -- "SAFE_STOP and EPB hold" --> HYD
```

---
