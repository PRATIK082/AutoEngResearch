# ECU-CH-PED-PROT Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ped-prot.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ped-prot.md).

## 1. ECU Working Concept and Architecture Placement

### 1.1 Working concept

`ECU-CH-PED-PROT` covers two distinct functions that the canonical catalogue groups under one ID: (a) **pedestrian impact detection and active-hood pyrotechnic deployment** (ASIL D *(illustrative)*), and (b) **Acoustic Vehicle Alerting System (AVAS)** for low-speed electric operation (QM–ASIL A *(illustrative)*, UN R10 / local sound regulations). Bumper/front-impact sensors and hood-hinge or lift sensors are aggregated at `ZCU-FL`; detection confidence is computed in the ASIL-D isolation partition and forwarded over E2E/SecOC-protected CAN FD to the dual-microcontroller Airbag Control Unit (`ECU-CH-CRASH` / `ECU-CH-SRS`), where the **hood pyro firing channel lives inside the ACU** alongside airbag squibs and belt tensioners [R3][R6]. This explicitly resolves reality gap G4/G7: pyrotechnic loops are not fired from a body ZCU software partition; both ACU microcontrollers must AND-confirm the event, external safing FETs gate the loop, and 100–200 ms fire-energy capacitors at nominal 18 V preserve autarkic deployment if battery power is severed [R6].

AVAS synthesizes a compliant speed-dependent acoustic signature in the QM–ASIL A `ZCU-FL` domain with an independent hardware mute path tied to the safety partition: a partition or amplifier fault mutes AVAS safely and sets `CH_PEDP_AVAS_State`, never influencing pedestrian pyro deployment. Irreversible hood pyro diagnostic routines are interlocked to standstill and safing verification via UDS `0x31` under `0x29` Authentication, and remain locked until an authenticated service reset [R2][R11].

Canonical SWCs from the D2 derivation: `SWC-CH-PEDP-SENSE`, `SWC-CH-PEDP-PYRO`, `SWC-CH-PEDP-AVAS`, `SWC-CH-PEDP-PART`. This dossier derives all four with explicit ACU-vs-ZCU boundary contracts.

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-CH-PED-PROT` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-safe actuator loop | **PASS — split boundary.** Front impact sensing and confidence class run in `ZCU-FL` ASIL-D hardware-isolated partition; final firing decision is inside `SAFETY-ISLAND` dual-µC ACU | No `HPC`/`ZCU` scheduler owns an unguarded pyro FET [R3][R6] |
| `G2` | Regional I/O, high channel count, local power switching | **PASS for sensing/AVAS.** Bumper sensors, hood hinge/lift sensors and AVAS amplifier termination are `ZCU-FL` regional I/O | AVAS amp fault is contained in QM–ASIL A domain [R3] |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration → `HPC` | **Boundary only.** `ECU-CH-VDC` may consume post-deployment vehicle state; `ECU-SY-OTA` orchestrates signed updates | No `HPC` dependency in impact detection or firing |
| `G4` | Safety redundancy requiring shared/isolated capacity | **PASS with reparenting.** Hardware-isolated ASIL-D partition on `ZCU-FL` for sensors plus dual-µC AND gate inside ACU for pyro; MPU/WCET/DMA/FFI evidence required for the ZCU partition | Without FFI evidence the ZCU partition inherits the highest ASIL [R1][R2]; production pyro loops live inside ACU [R6] |
| `G5` | Legacy certified black-box supplier algorithm | **PASS — ACU certified algorithm.** Certified pedestrian-impact and safing algorithms run inside the dual-µC ACU behind a secured gateway | Reuse requires SEooC assumptions-of-use and integration verification at original ASIL [R1][R6] |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `ZCU-FL` isolated partition for sensing/AVAS + `SAFETY-ISLAND` dual-µC ACU for hood pyro firing channel | Catalogue §3, `G1`, `G4`, `G7` |
| SoC class | `ZCU-FL` S32K3-class MCU with MPU, HSM, watchdog *(illustrative)*; ACU main + safety µC with independent clocks/supplies, two isolated 18 V deployment regulators and PSI5 peripheral [R6][R7] | Catalogue §3 *(illustrative)*; [R6][R7] |
| Software stack | AUTOSAR Classic Platform R24-11 on both boundaries: `RTE`, `E2E` Library P05, `SecOC`, `Com`, `CanIf`/`LinIf`, `Dem`, `Dcm`, `WdgM`, `FiM`, `NvM`, `Csm` | [R2][R3]; stack selection |
| External interfaces | Bumper/impact accelerometer and hood hinge/lift sensors (PSI5 two-wire satellite bus or dedicated analogue link); CAN FD to ACU (`E2E P05 + SecOC`) and `ZCU-FL` diagnostics gateway; AVAS speaker/amplifier driver; pyro firing loop and safing FETs inside ACU [R6][R7] | Catalogue §3; [R6][R7] |
| Supply voltage | `ZCU-FL` 9–16 V nominal LV feed with isolated sensor reference; ACU fire-energy capacitor reserve providing **100–200 ms** autarkic operation and nominal **18 V** deployment rail [R6] | [R6]; `ZCU-FL` rail limits *(assumption)* |
| Pyro timing envelope | Impact confidence sent to ACU within 10 ms *(illustrative)*; ACU sensing + AND gating + inflator command 12–18 ms [R9]; hood lift actuator deployment within calibrated pedestrian-protection window *(assumption)* | 10 ms *(illustrative)*; 12–18 ms [R9] |
| AVAS envelope | Speed-dependent acoustic level and frequency profile per UN R10 and local sound regulations *(market-specific, not numerically fixed here)*; muted on amplifier fault or safety lockout | *(market calibration)*; [R4] |
| Thermal envelope | Ambient -40 to +85 °C *(assumption)*; junction -40 to +125 °C; capacitor ESR and squib-loop resistance derate at cold soak *(assumption)*; charge timeout latches `B0002` *(illustrative)* | *(assumption)* + [R6] |
| EMC / environmental | UN R10 EMC (including AVAS and pedestrian sensor immunity), ISO 16750 and LV 124 transients/mechanical stress; no unintended hood firing or AVAS spurious tone during conducted transient test | [R3][R4]; *(test limits not reproduced here)* |
| FTTI budget | Pyro unintended-deployment FTTI 10 ms *(illustrative)* with dual-µC AND gating; ASIL D probabilistic target `10^-8 /h` class [R6] | 10 ms *(illustrative)*; `10^-8 /h` [R6] |

### 1.4 Variant applicability

| Variant | Applicability | Configuration / calibration delta |
|---|---|---|
| `VAR-CEV-001` (CEV) | Full pedestrian impact detection, active-hood pyro channel inside ACU and AVAS for electric operation | Enable `CH_PEDP_HoodFire` ACU channel and `AVAS_Enable`; 100–200 ms capacitor reserve [R6] |
| `VAR-PSUV-001` (PSUV) | Higher front mass bumper calibration and AVAS level map | Impact threshold and hood-lift energy DID scaled by front mass; ACU AND gate unchanged |
| `VAR-CVAN-001` (CVAN) | AVAS enabled where electric; active-hood pyro market-gated off | `PedHoodPyroEnable` cleared in ACU; spurious hood command reports `B0010` *(illustrative)*; AVAS continues under UN R10 |

Variant selection is read at `LV_INIT` from a signed `NvM` block plus hard straps; CRC mismatch inhibits the hood firing loop (`B0001` *(illustrative)*) while preserving EDR and AVAS safe mute.

---
