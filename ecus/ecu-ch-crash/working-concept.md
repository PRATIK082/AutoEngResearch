# ECU-CH-CRASH Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-crash.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-crash.md).

## 1. ECU Working Concept and Architecture Placement

### 1.1 Working concept

`ECU-CH-CRASH` is the ASIL-D crash-sensing and classification function inside the production **dual-microcontroller Airbag Control Unit (ACU)**. It acquires two-wire PSI5 satellite accelerometers (front, side and pressure sensors) plus ACU-internal longitudinal/lateral accelerometers and a safing sensor, performs crash discrimination in a main microcontroller, and feeds a safety microcontroller that holds an independent safing gate. **Pyro firing occurs only inside the dual-uC ACU boundary**: both microcontrollers must independently confirm a timely correlated crash event (AND-gated firing decision), external safing FETs open only when both controller outputs and the safing sensor agree, and a dedicated fire-energy capacitor provides 100–200 ms of autarkic operation with nominal 18 V deployment voltage if the vehicle battery is severed early in the crash [R6][R7]. This closes reality gaps G5 and G7: pyrotechnic loops are not driven by a body ZCU software partition [R3].

The `ECU-CH-CRASH` functional ID owns satellite acquisition, crash classification, the ACU safety interface and EDR deployment-time recording; `ECU-CH-SRS` owns squib/tensioner loop drive and firing capacitors in the same physical ACU. `ECU-CH-PED-PROT` hood pyro is treated as an additional safing-gated firing channel of this ACU, not a stand-alone pyro controller [R3][R7]. Irreversible deployment is blocked during all diagnostic routines unless vehicle speed is zero and safing is verified; post-crash states request HV isolation via `ECU-EN-PWR` under UN R100 and hold braking via `ECU-CH-EBCM`/`ECU-CH-EPB` [R4][R8].

Canonical SWCs from the D2 derivation: `SWC-CH-CRASH-PSI5`, `SWC-CH-CRASH-CLASS`, `SWC-CH-CRASH-IF`. This dossier derives those three plus `SWC-CH-CRASH-SAFING` (dual-µC AND gate and safing FET supervision) and `SWC-CH-CRASH-EDR` (deployment-time and pre-crash record) to make the dual-uC firing chain explicit.

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-CH-CRASH` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-safe actuator loop | **PASS — decisive.** Dedicated `SAFETY-ISLAND` dual-µC ACU; sensing-to-inflator decision stays local with no `HPC`/`ZCU` scheduler in the firing path | Sensing 10–15 ms, inflator command 2–3 ms, bag fill ~30 ms [R9] |
| `G2` | Regional I/O, high channel count, local power switching → `ZCU` | **Not applicable for pyro.** Only PSI5 satellite bus termination and sensor interfaces may be routed via regional gateways; firing FETs stay inside ACU | Reparenting pyro to a ZCU violates G4/G7 evidence [R3] |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration → `HPC` | **Boundary only.** `ECU-CH-VDC`/`ECU-CH-EBCM` consume post-crash brake-hold requests; `ECU-SY-OTA` orchestrates signed updates | No `HPC` dependency in crash discrimination or firing |
| `G4` | Safety redundancy requiring shared/isolated capacity | **PASS — dual-µC AND gate.** Main and safety microcontrollers with independent clocks, supplies, accelerometers and safing path; two isolated deployment voltage regulators | Dual-µC ACU achieves ASIL D for unintended deployment where single-µC does not [R6] |
| `G5` | Legacy certified black-box supplier algorithm | **PASS — certified ACU.** Certified crash-discrimination algorithm and ASIL-D airbag IC reused inside the ACU behind a secured CAN FD gateway | Reuse requires SEooC assumptions-of-use and integration verification at original ASIL [R1][R6] |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `SAFETY-ISLAND` dual-µC ACU; `ECU-CH-CRASH` + `ECU-CH-SRS` are two functional allocations in one physical enclosure | Catalogue §3, `G1`, `G4`, `G7` |
| SoC class | AURIX TC3x-class main µC + independent safety µC with lockstep, independent clock, separate deployment voltage regulators, HSM and PSI5 peripheral *(illustrative selection)* | Catalogue §3; [R6][R7] *(illustrative part class)* |
| Software stack | AUTOSAR Classic Platform R24-11: `RTE`, `E2E` Library P05, `SecOC`, `Com`, `CanIf`, `Dem`, `Dcm`, `WdgM`, `FiM`, `NvM`, `Csm`; safety µC runs partitioned ASIL-D safing supervisor | [R1][R6]; stack selection |
| External interfaces | Two independent PSI5 two-wire satellite channels (125 kbps, 189 kbps optional, 8–24 data bits + parity or 3-bit CRC, ~50 mA quiescent, +20 mA data sink, 1 µs MCU timestamp) [R7]; ACU internal accelerometers; CAN FD safety bus to `VDC`/`EBCM`/`EPB` and `ECU-EN-PWR`; squib/tensioner and active-hood pyro firing loops (inside ACU) [R6] | [R6][R7] |
| Supply voltage | 9–16 V nominal LV critical feed plus dedicated fire-energy capacitors providing **100–200 ms** autarkic operation; nominal **18 V** deployment rail with two fully isolated deployment voltage regulators [R6] | [R6] (production IC documentation) |
| Crash timing envelope | Sensing 10–15 ms; inflator signal 2–3 ms; bag inflation ~30 ms; 13 cm minus 30 ms criterion implies ~15–20 ms sensing at 48 km/h barrier; belt tensioner ~4 kN [R9] | [R9] (NASA EDR assessment) |
| EDR envelope | Deployment time range 0–250 ms, `+/-2 ms` accuracy, 1 ms resolution; crash-test first-stage commands 2.5–17.5 ms [R9][R10] | [R9][R10] (49 CFR 563.5, EDR studies) |
| Thermal envelope | Ambient -40 to +85 °C *(assumption)*; junction -40 to +125 °C with capacitor ESr derate at cold soak *(assumption)*; capacitor charge diagnostic latches `B0002` *(illustrative)* | *(assumption)* + [R6] |
| EMC / environmental | UN R10 EMC, ISO 16750 load dump / ISO 7637-2 transients, LV 124 mechanical shock/vibration; no unintended squib firing during conducted transient or ESD test | [R3]; *(test limits not reproduced here)* |
| FTTI budget | Unintended-deployment FTTI 10 ms *(illustrative)*; ASIL D tolerable hazard rate `10^-8 /h` cited for two-µC ACU probabilistic model [R6] | 10 ms *(illustrative)*; `10^-8 /h` [R6] |

### 1.4 Variant applicability

| Variant | Applicability | Configuration / calibration delta |
|---|---|---|
| `VAR-CEV-001` (CEV) | Full front/side/rear PSI5 satellite set, pedestrian bumper sensors and active-hood pyro channel; post-crash HV isolation | Enable `CH_PEDP_ImpactConf` routing to ACU hood firing channel; UN R100 HV disconnect request [R4] |
| `VAR-PSUV-001` (PSUV) | Higher mass crash pulse discrimination and rear-seat tensioner channels | Mass-dependent discriminator DID; dual-µC AND gate unchanged |
| `VAR-CVAN-001` (CVAN) | Frontal + side airbags and belt tensioners; pedestrian hood pyro omitted or market-gated | `PedHoodPyroEnable` bit cleared; hood loop reports `B0010` *(illustrative)* if commanded |

Variant selection is read at `LV_INIT` from a signed `NvM` block plus hard straps; CRC mismatch inhibits all firing loops (`B0001` *(illustrative)*) while preserving EDR recording.

---
