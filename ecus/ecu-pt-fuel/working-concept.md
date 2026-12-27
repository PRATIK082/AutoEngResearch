# ECU-PT-FUEL Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fuel.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fuel.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-FUEL` is the in-tank or near-tank fuel pump and supply module controller for ICE, HEV and PHEV derivatives. It drives the low-pressure lift pump (brushed PWM or brushless three-phase), acquires fuel level and tank temperature, supervises pump current, dry-run and over-temperature, and reports fault status back to the homologated engine controller `ECU-PT-ECM` / `ECU-PT-PCM` over LIN or CAN FD with an independent duty-cycled monitor line on legacy PWM variants. The engine controller retains **fuel pressure closed-loop control**, **fuel injection authority** and **OBD/MIL/IUPR legal ownership**; `ECU-PT-FUEL` is an ASIL-B actuator and sensing module hosted on `ZCU-RL` with passive-safe defaults.

**Working concept in one paragraph.** After ignition-on and enable from `ECU-PT-ECM`/`PCM`, the fuel module validates LIN/CAN FD command freshness, supply voltage and pump current path before starting the pump at the commanded duty or speed. On modern electronic returnless fuel systems (ERFS) the engine controller closes the fuel-rail pressure loop using a rail pressure sensor, while the pump module executes the speed/duty demand and returns measured pump duty, current and diagnostic state. If the command link fails, the module applies a documented fail-operational/limp default *(illustrative: hold last valid duty or high-speed default while the engine controller detects the loss)*, never closes an injection or torque loop locally, and reports `U0100`/`U0293`. Dry-run, pump stall, overcurrent, short-to-ground, open circuit or over-temperature lead to pump shutdown or duty clamp, a fault report to the engine controller, and a driver tell-tale via `ZCU-RL` when fuel starvation creates a loss-of-drive risk. All OBD confirmation, MIL illumination and IUPR counters are executed by the homologated emissions ECU, not by the zone host.

### 1.1 Placement gate G1–G5 decision for `ECU-PT-FUEL`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-FUEL` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI or HV isolation consequence | **Not triggered.** Fuel supply has 50–300 ms *(illustrative)* actuator tolerance; no torque or injection loop is closed at the tank | Do not host injection, ignition or pressure-closed-loop control in the fuel module |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Triggered.** Pump PWM/inverter, level sender and tank thermistor are rear-zone I/O with passive-safe default | Host on `ZCU-RL` with `S32K3` and eFuse-protected supply; ZCU loss de-energises pump without removing regenerative or HV drive torque |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered** for range estimation and diagnostics routing | `HPC-CENTRAL` / body domain may consume level data; pump command authority stays with `ECU-PT-ECM` / `PCM` |
| `G4` | Shared / split logic with supervisor | **Triggered.** `ECU-PT-ECM` / `PCM` owns OBD, MIL, IUPR and rail-pressure loop; `ZCU-RL` hosts pump driver | Explicit ECM↔ZCU-RL contract with command timeout, passive-safe default and unencrypted OBD diagnostic ownership per `G-03` |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Partially triggered** for brushless pump three-phase commutation and tank-level calibration | Keep pump commutation on a stable CP R24-11 `S32K3` platform; level-sender characteristic and dry-run thresholds remain signed OEM calibration |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `ZCU-RL` rear-left zone controller, in-tank/near-tank pump power electronics | Baseline catalogue; CAN FD or LIN to `ECU-PT-ECM` / `PCM`, optional duty-cycled FPM monitor line on legacy PWM variants |
| SoC class | `S32K3` 32-bit automotive MCU + high-current PWM / three-phase bridge driver + HSM *(illustrative selection from catalogue)* | AEC-Q100 qualified power stage; current shunt and thermistor inputs; eFuse-protected 12 V supply |
| Stack | AUTOSAR Classic Platform R24-11 on ZCU-RL partition; LIN 2.2A / CAN FD with E2E Profile 11 (8-byte classic CAN) or Profile 4 (CAN FD), SecOC on secured PDUs, UDS on DoCAN/DoIP | Profile 4/11 payload-dependent selection per [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Pump electrical envelope *(sourced)* | 25 kHz PWM to brushed pump with up to 15 A maximum current on a documented ERFS implementation; brushed command duty mapped to twice pump duty, with a discrete off command above the calibrated duty range; brushless variants use three-phase PWM from a tank-zone inverter module | Reported production ERFS control range and FPM feedback duty codes vary by platform and are *(illustrative)* outside the cited service-manual example |
| Power / thermal envelope | 12 V nominal, 9–16 V functional range *(illustrative)*; pump load up to 15 A peak *(sourced service example)*; control electronics 2–5 W steady *(assumption)*; fuel-wetted ambient -40..+85 deg C *(illustrative)* | Standby aligned with ~100 µA buck class [S-48]; eFuse load-shed and cold-crank hold-up coordinated with D6 `ECU-EN-EFUSE` |
| Memory / CPU budget | ZCU-RL shared partition: 128–256 KB Flash, 32–64 KB RAM *(assumption)*; pump task <= 20 percent core load at 10 ms cycle *(assumption)* | Static allocation; MPU isolation from body/lighting SWCs in the same ZCU |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-FUEL` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-ICE-PHEV` (ICE / PHEV derivatives only) | Electronic returnless fuel system with brushed 25 kHz PWM lift pump, fuel-rail pressure sensor owned by ECM/PCM, analog level sender | All 4 SWCs active; FPM diagnostic duty feedback and `P0230`/`P0231`/`P0232`/`P023F`/`P018B` monitoring path |
| `VAR-CEV-001` (Compact EV) | **Not instantiated.** Pure BEV has no liquid-fuel supply module | No SWCs active; ID reserved for superset catalogue only |
| `VAR-CVAN-001` (Commercial van / fleet) | Brushless three-phase in-tank pump with tank-zone inverter, 24 V LV option *(illustrative)*, high-cycle endurance logging and enhanced dry-run protection | All 4 SWCs active; three-phase current-balance diagnostics and extended thermal derate table |

**Trace:** `REQ-PT-FUN-005`, `REQ-PT-IF-006`, `REQ-PT-ENV-002`, `UC-PT-04`, `UC-PT-13`; gaps `G-02`, `G-03`.

---
