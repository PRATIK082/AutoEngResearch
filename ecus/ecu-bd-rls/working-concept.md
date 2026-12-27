# ECU-BD-RLS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-rls.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-rls.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-BD-RLS` is the **windscreen-mounted optical rain and ambient-light sensing function**: it modulates an IR emitter, synchronously demodulates reflected IR from the windscreen, measures wide/narrow-angle ambient illuminance, and publishes filtered `RainIntensity`, `AmbientLux`, validity and contamination status to the `ZCU-FL` lighting and wiper decision path *[Ref 3, Ref 13]*. Production RLS is a LIN sensor to the body/wiper controller, which owns the actual lamp and wiper actuation; therefore **the sensor reports measurements and validity only and never decides lamp or wiper actuation**. Catalogue `ASIL-B` is provisional: web-evidence G-07 records QM or ASIL-A sensor integrity with the safety decision allocated to the `ZCU-FL` wiper/lighting path pending OEM HARA.

| Property | Value | Basis |
|---|---|---|
| Catalogue row | `ECU-BD-RLS`, Rain / Light Sensor ECU, `DERIVED (existing ecus/rain-light-sensor)`, `ZCU-FL`, `S32K3`, `LIN`, `ASIL-B`, `ZCU` | [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; [D4 domain](../domains/04-body-comfort-lighting.md) §6 |
| Host / SoC class | `ZCU-FL` logical sensor function with windscreen smart LIN optical sensor node; catalogue `S32K3`-class zonal MCU *[Ref 3, Ref 13]* | Catalogue SoC class *(illustrative)* |
| Stack | AUTOSAR Classic Platform R24-11 on the zone side: LinIf/LinTp, Com/PduR/CanIf, E2E protection on republished CAN FD frames, Dem/FiM/Dcm/NvM/WdgM, UDS + UDSonLIN `0x3C`/`0x3D` *[Ref 5, Ref 6, Ref 7]* | Standard-based |
| Safety target | Catalogue `ASIL-B` *(illustrative pending OEM HARA)*; web-evidence G-07 allocates QM/ASIL-A to the sensor and ASIL-B decision to `ZCU-FL` wiper/lighting path; safe state = `validity = INVALID`, lux sentinel `0xFFFF` and sensor-fault status so the zone falls back to manual or fail-to-ON dipped beam and fixed-interval intermittent wiping | [Ref 1, Ref 3, Ref 13], web-evidence G-07 |
| Power envelope | 12 V nominal, ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start, -14 V / 60 s reverse polarity *[Ref 8]*; optical sensor RUN <50 mA *(operating-class reference)*; parked quiescent target <100 µA per 12 V ECU *(sourced target)* with low-Iq LDO <3 µA *[Ref 9]* | [Ref 8, Ref 9, Ref 13], rest *(illustrative)* |
| Thermal envelope | Windscreen optical node ambient -40 to 85 degC; IR emitter duty thermally compensated over temperature *(illustrative)* | *(illustrative)* |
| Timing envelope | **Calibration conflict (unresolved):** BCM baseline 100 ms reporting and 1 s frame-age timeout vs spec 002 20 ms reporting and 60 ms LIN timeout; both profiles are configurable calibration options pending OEM timing specification. **UN R48 Annex 13 normative**: dipped beam ON <=2 s below 1,000 lx, OFF >5 s and <=300 s above 7,000 lx; ADB OFF above 7,000 lx *[Ref 1, Ref 2]*. Optical self-test <=50 ms *(illustrative)*; wake qualification 10 ms and sleep delay 2–5 s *(assumption)* | [Ref 1, Ref 2], rest *(illustrative)* / *(assumption)* |

### 1.1 Placement gate decision G1–G5

| Gate | Canonical decision rule | Application to `ECU-BD-RLS` |
|---|---|---|
| **G1** | ASIL-D / FTTI under 20 ms / direct fail-safe actuator loop → `EDGE-LOCAL` or `SAFETY-ISLAND` | **Not applicable.** Sensor has no direct actuator loop; fast optical safety reaction is a validity flag consumed by `ZCU-FL`. |
| **G2** | Regional I/O, power distribution, local actuation, high channel count → `ZCU-<POS>` | **Governing gate.** Windscreen LIN channel, diagnostic gateway, lux/wiper decision hand-off and E2E republication reside in `ZCU-FL`. |
| **G3** | Fusion, optimisation, graphics, OTA orchestration → `HPC-*` | **Indirect.** `HPC-ADAS` consumes `AmbientLux` via `ZCU-FL` for ADB cut-off above 7,000 lx; `HPC-CENTRAL` manages OTA campaigns. |
| **G4** | Redundancy, portability, failover → `SHARED` | **Active.** `ZCU-FL` lighting/wiper decision can use manual switch state and predicted twilight fallback on RLS INVALID; peer `ZCU-FR` shares ambient status *(assumption)*. |
| **G5** | Certified supplier black box → retain `EDGE-LOCAL` | **Not used** for functional partitioning. The optical sensor node is an intelligent LIN responder with documented HSI and INVALID safe state. |

**Gate path:** `G2` primary + `G4` decision fallback; matches canonical `G2` in [D4 domain](../domains/04-body-comfort-lighting.md) §6 with G-07 safety-decision split.

### 1.2 Variant applicability

| Variant | Applicability of `ECU-BD-RLS` | Configuration delta *(assumption)* |
|---|---|---|
| `VAR-CEV-001` | Ambient lux plus rain intensity for automatic wiper and auto headlamp | Wide-angle ambient channel only; no narrow tunnel channel; optional rain channel |
| `VAR-PSUV-001` | Full rain/light sensor with wide + narrow ambient channels, tunnel bridge and ADB 7,000 lx cut-off input | Both ambient channels; contamination detection; 20 ms or 100 ms LIN profile coding |
| `VAR-CVAN-001` | Ambient lux for auto headlamp; rain input optional | Reinforced 24 V sensor supply protection; tunnel channel coded off |

Variant coding is authenticated NVM with CRC and monotonic version; invalid CRC holds `validity = INVALID` and lux sentinel `0xFFFF`.

---
