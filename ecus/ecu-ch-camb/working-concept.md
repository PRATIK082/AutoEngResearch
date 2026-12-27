# ECU-CH-CAMB Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-camb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-camb.md).

## 1. ECU Working Concept and Architecture Placement

### 1.1 Working concept

`ECU-CH-CAMB` commands rear-axle active camber and toe link actuators so that `ECU-CH-VDC` can shape tyre contact-patch alignment during cornering, load transfer and stability interventions. It is a **lower-authority active chassis function** compared with `ECU-CH-EPS` and `ECU-CH-RWS`: every target angle is bounded by `CH_VDC_CAMB_Limit`, a speed-dependent envelope, and an end-stop/rate limiter before any 48 V or 12 V actuator driver is enabled. Two independent angle feedback channels per corner (`CH_CAMB_ActDeg_1`, `CH_CAMB_ActDeg_2`) are compared against the kinematic reference; divergence, end-stop stall or thermal derate drives the function to **neutral camber/toe and speed-dependent inhibit**, never to an unbounded angle.

The controller is hosted on `ZCU-RR` with a hardware-protected ASIL-B partition (MPU, bounded WCET, dedicated DMA and E2E endpoint) separated from QM body/zonal I/O under ISO 26262-6:2018 7.4.9 and ISO 26262-9:2018 Clause 6 [R4][R5]. It is not in the primary brake/steer closed loop: `ECU-CH-VDC` retains final yaw authority and can cancel a camber/toe command within its own FTTI. Production reality is that active camber/toe is supplier-specific and commonly integrated into a central Electronic Chassis Platform with axle-local 48 V actuator controllers rather than a stand-alone `ZCU-RR` box [R3][R10].

Canonical SWCs from the D2 derivation: `SWC-CH-CAMB-KIN`, `SWC-CH-CAMB-CTRL`, `SWC-CH-CAMB-GUARD`. This dossier derives those three plus `SWC-CH-CAMB-DIA` for E2E, diagnostics and FFI supervision.

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-CH-CAMB` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-safe actuator loop | **Not primary.** Active camber/toe is ASIL B *(illustrative)*; final yaw stability stays in `ECU-CH-VDC` on `SAFETY-ISLAND` | No direct ASIL-D closed loop on `ZCU-RR` claimed [R1] |
| `G2` | Regional I/O, local bus, high channel count, local power switching | **PASS — decisive.** Rear-axle left/right actuator drivers, angle sensors and thermal monitoring are regional I/O hosted on `ZCU-RR` | Axle-local 48 V power path plus 12 V logic feed [R10] |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration → `HPC` | **Boundary only.** `ECU-CH-VDC` computes the stability envelope; `ECU-CH-CAMB` executes bounded local control | OTA orchestration stays with `ECU-SY-OTA`; no `HPC` dependency in local actuator loop |
| `G4` | Safety redundancy requiring shared/isolated capacity | **PASS with FFI evidence.** Hardware-isolated ASIL-B partition on `ZCU-RR`; QM zonal software cannot write actuator enable registers | Without MPU/WCET/DMA/linker evidence, partition inherits the highest ASIL [R4][R5] |
| `G5` | Legacy certified black-box supplier algorithm | **Optional.** Certified kinematic conversion may be reused behind a secured gateway | Reuse requires SEooC assumptions-of-use and integration verification [R1] |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `ZCU-RR`, rear-axle regional controller with isolated actuator partition | Catalogue §3, `G2` |
| SoC class | S32K3-class automotive MCU with MPU, hardware watchdog, HSM and eMIOS for actuator PWM *(illustrative selection)* | Catalogue §3 *(illustrative)* |
| Software stack | AUTOSAR Classic Platform R24-11: `RTE`, `E2E` Library P05, `SecOC`, `Com`, `CanIf`/`LinIf`, `Dem`, `Dcm`, `WdgM`, `FiM`, `NvM`, `Csm` | [R6][R7]; stack selection |
| External interfaces | CAN FD safety/vehicle bus to `ECU-CH-VDC` (E2E P05 + SecOC); LIN or CAN FD local actuator links; dual independent angle sensors per side; 48 V Terminal 40 actuator power stage and 12 V Terminal 30 logic supply [R10] | Catalogue §3; [R10] |
| Supply voltage | 12 V Terminal 30 logic and 48 V Terminal 40 power net *(production 48 V chassis pattern from [R10])*; undervoltage/overvoltage monitored per rail | [R10] (production pattern); rail limits *(assumption)* |
| Actuator envelope | Bounded camber/toe angle `+/-2.9°–5°` at high speed and up to `+/-10°` low-speed manoeuvring variant *(assumption adapted from RWS literature [R9])*; rate `>= 25°/s` *(assumption [R9])*; 5 ms chassis control cycle [R10] | *(assumption)* [R9]; 5 ms [R10] |
| Thermal envelope | Ambient -40 to +85 °C *(assumption)*; junction -40 to +125 °C with derate above +105 °C *(assumption)*; thermal model feeds angle-rate ceiling and DTC `C1B01` *(illustrative)* | *(assumption)* — pending actuator dyno |
| EMC / environmental | UN R10 EMC, ISO 16750 load dump and ISO 7637-2 transients, LV 124 mechanical/thermal stress | [R3]; *(test limits not reproduced here)* |
| FTTI budget | 50 ms *(illustrative)* for camber/toe loss of authority; UN R79 Annex 4 ASE failure behaviour verified by 100 m radius circular test at 80 km/h plus manufacturer transient test [R2] | 50 ms *(illustrative)*; [R2] |

### 1.4 Variant applicability

| Variant | Applicability | Configuration / calibration delta |
|---|---|---|
| `VAR-CEV-001` (CEV) | Full active camber/toe with VDC stability assist and ADS comfort/yaw shaping | Enable `CH_VDC_CAMB_Limit` high-authority map; 48 V actuator power path; 5 ms command cycle [R10] |
| `VAR-PSUV-001` (PSUV) | Reduced rear camber authority, higher rear axle load compensation | Scale kinematic feedforward by rear-axle load DID; neutral-on-fault unchanged |
| `VAR-CVAN-001` (CVAN) | Active camber/toe disabled or passive kinematic toe only | `CambEnable` feature bit cleared; `SWC-CH-CAMB-CTRL` holds neutral and reports `C1B02` *(illustrative)* if nonzero command received |

Variant selection is read at `LV_INIT` from a signed `NvM` block plus board straps; CRC mismatch sets `C1B03` *(illustrative)* and inhibits actuator enable.

---
