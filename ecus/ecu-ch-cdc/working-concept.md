# ECU-CH-CDC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-cdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-cdc.md).

## 1. ECU Working Concept and Architecture Placement

### 1.1 Working concept

`ECU-CH-CDC` regulates four semi-active continuous damping valves (one per corner) to modulate suspension force in real time. `SWC-CH-CDC-SKY` computes skyhook/groundhook current references from body acceleration, wheel/body relative velocity and driver mode; `SWC-CH-CDC-VALVE` converts references into current-limited PWM drive for proportional damping valves with live current feedback; `SWC-CH-CDC-DIAG` supervises valve open/short, piston-velocity sensor plausibility and UDS characterisation; `SWC-CH-CDC-FFI` maintains the MPU-backed ASIL-B partition boundary on `ZCU-RL` against co-resident QM body and lighting software [R4][R5].

Semi-active dampers cannot inject net energy: the **passive-safe state** is achieved by driving valves to a bounded passive damping current or holding the last known-safe current with a fail-safe watchdog path, never by losing damping altogether through an open-circuit driver without detection. Every current reference is bounded by a conservative damper-characteristic map and a rate limiter; `ECU-CH-VDC` retains yaw/roll authority and can cancel comfort/dynamics damping interventions. Production active chassis is organised around a central Electronic Chassis Platform coordinator plus axle-local 48 V actuator controllers with a 5 ms command cadence and 12 V Terminal 30 logic / 48 V Terminal 40 power [R10]; `ECU-CH-CDC` is a functional allocation within that platform, not necessarily a standalone box [R3].

Canonical SWCs from the D2 derivation: `SWC-CH-CDC-SKY`, `SWC-CH-CDC-VALVE`, `SWC-CH-CDC-DIAG`. This dossier derives those three plus `SWC-CH-CDC-FFI` to make zonal coexistence evidence explicit.

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-CH-CDC` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-safe actuator loop | **Not primary.** Damping is ASIL B *(illustrative)* and semi-active; no direct ASIL-D closed loop on `ZCU-RL` | Primary brake/steer loops stay in `SAFETY-ISLAND` [R1] |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching | **PASS — decisive.** Four proportional-valve current drivers, body/wheel accel acquisition and local LIN actuator links are regional I/O on `ZCU-RL` | Axle-local actuator electronics with 12 V/48 V supply partition [R10] |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration → `HPC` | **Boundary only.** `ECU-CH-VDC` and `ECU-CH-ARS`/`ECU-CH-ASUS` provide stability and roll coordination; `ECU-SY-OTA` owns update orchestration | No `HPC` dependency in damper current loop |
| `G4` | Safety redundancy requiring shared/isolated capacity | **PASS with FFI evidence.** Hardware-isolated ASIL-B partition on `ZCU-RL`; QM zonal tasks cannot overwrite valve PWM registers | Without MPU/WCET/DMA/linker evidence, partition inherits highest ASIL [R4][R5] |
| `G5` | Legacy certified black-box supplier algorithm | **Optional.** Certified skyhook/groundhook or valve-characterisation algorithm may be reused behind a secured gateway | Reuse requires SEooC assumptions-of-use and integration verification [R1] |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `ZCU-RL`, regional controller with isolated damping partition | Catalogue §3, `G2` |
| SoC class | S32K3-class automotive MCU with MPU, HSM, watchdog and high-resolution PWM timers *(illustrative selection)* | Catalogue §3 *(illustrative)* |
| Software stack | AUTOSAR Classic Platform R24-11: `RTE`, `E2E` Library P05, `Com`, `CanIf`/`LinIf`, `Dem`, `Dcm`, `WdgM`, `FiM`, `NvM`, `Csm` | [R6]; stack selection |
| External interfaces | CAN FD bus to `ECU-CH-VDC` and `ECU-CH-ASUS`/`ECU-CH-ARS` (E2E P05 + SecOC); LIN or CAN FD local valve/axle links; body acceleration and piston-velocity sensors; four proportional valve current drivers; 12 V Terminal 30 logic and 48 V Terminal 40 power where 48 V active chassis is fitted [R10] | Catalogue §3; [R10] |
| Supply voltage | 9–16 V nominal 12 V Terminal 30 logic; optional 48 V Terminal 40 actuator supply for 48 V chassis variants [R10]; undervoltage/overvoltage monitored per rail | [R10] (production pattern); numeric limits *(assumption)* |
| Damper current envelope | `0–2.0 A` per proportional valve *(illustrative)* with `+/-0.05 A` regulation error *(assumption)*; 5 ms chassis command cadence [R10] | Current envelope *(illustrative/assumption)*; 5 ms [R10] |
| Thermal envelope | Ambient -40 to +85 °C *(assumption)*; junction -40 to +125 °C with derate above +105 °C *(assumption)*; valve coil thermal model bounds continuous duty | *(assumption)* — pending damper rig calibration |
| EMC / environmental | UN R10 EMC, ISO 16750 load dump and ISO 7637-2 transients, LV 124 mechanical/thermal stress; no unintended damping step during conducted transient test | [R3]; *(test limits not reproduced here)* |
| FTTI budget | 20 ms *(illustrative)* from loss of authority to passive damping; UN R79 Annex 4 ASE failure test envelope applies to chassis active systems [R2] | 20 ms *(illustrative)*; [R2] |

### 1.4 Variant applicability

| Variant | Applicability | Configuration / calibration delta |
|---|---|---|
| `VAR-CEV-001` (CEV) | Full skyhook/groundhook with comfort, normal and dynamics modes plus VDC roll/yaw coordination | 5 ms command cadence [R10]; high damper current ceiling; `CH_CDC_Mode` from driver and `ECU-CH-VDC` |
| `VAR-PSUV-001` (PSUV) | Higher sprung mass and load-dependent compression/rebound map | Load-scaled damper characteristic DID; passive-safe current unchanged |
| `VAR-CVAN-001` (CVAN) | Passive or limited semi-active damping | `CdcEnable` feature bit cleared; `SWC-CH-CDC-VALVE` holds calibrated passive current and reports `C1C02` *(illustrative)* on nonzero command |

Variant selection is read at `LV_INIT` from a signed `NvM` block plus hard straps; CRC mismatch sets `C1C03` *(illustrative)* and forces passive current.

---
