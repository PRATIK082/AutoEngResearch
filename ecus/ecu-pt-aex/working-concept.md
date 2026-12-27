# ECU-PT-AEX Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-aex.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-aex.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-AEX` is the pack-of-actuators controller for active exhaust flap and bypass valves on the rear axle zone controller `ZCU-RR`. It drives a LIN 2.2A servo/stepper actuator that positions an exhaust flap to modulate back-pressure, exhaust gas temperature distribution, acoustic character and catalyst/aftertreatment warm-up. It is a **zonal actuator driver**, not an emissions homologation owner: target position, thermal inhibit and diagnostic authority remain with the homologated engine/emissions controller `ECU-PT-ECM` or merged `ECU-PT-PCM` ([web-evidence G-03](../web-evidence/01-powertrain-propulsion.md)). The flap is mechanically spring-biased or held to the **passive-open / minimum-back-pressure** position so that loss of LIN communication, loss of 12 V supply or actuator overcurrent cannot close the exhaust and create excessive back-pressure or Tb exhaust over-temperature.

**Working concept in one paragraph.** On `ZCU-RR` boot, signed variant bindings select the valve geometry, end-stop calibration and LIN diagnostic schedule. The `ZCU-RR` gateway forwards a position request from `ECU-PT-ECM`/`PCM` over CAN FD E2E to the LIN master task; the AEX function validates the heartbeat, end-stop plausibility and exhaust-temperature inhibit, then commands the actuator with closed-loop position feedback (potentiometer or Hall). A thermal inhibit from the emissions controller or a local exhaust-temperature/back-pressure model forces the flap to the passive-open target. Any LIN timeout, galvanic fault, actuator stall, end-stop overcurrent or loss of ZCU supervision drives the fail-safe branch: disable motor H-bridge, verify spring-return/passive-open position where feedback exists, report the fault to `ECU-PT-ECM`/`PCM` for OBD/MIL ownership (UN R154 §5.10 / UN R83 §4.10) and log a UDS DTC. No `ECU-PT-AEX` output may change propulsion torque, contactor state or braking authority (`G2`, `REQ-PT-SAF-007`).

### 1.1 Placement gate G1–G5 decision for `ECU-PT-AEX`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) and [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-AEX` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Not triggered.** Passive-open spring return is mechanically fail-safe; response window 50–300 ms *(illustrative)* is adequate for exhaust thermal dynamics | No dedicated `EDGE-LOCAL` safety ECU; keep motor drive under `ZCU-RR` |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-A | **Triggered.** Rear-of-vehicle LIN actuator, temperature and end-stop sensing near the exhaust route | Host on `ZCU-RR` with dedicated LIN transceiver, current-sense and thermal derate; `ZCU` load/thermal interference must not extend the safe-state latency |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered** for acoustic drive-mode and thermal strategy only | `HPC-CENTRAL` / drive-mode policy may advise; `ECU-PT-ECM`/`PCM` retains final command and OBD/MIL authority |
| `G4` | Shared / split logic with supervisor | **Triggered** at the `ZCU-RR` gateway boundary | Separate the ASIL-A *(illustrative)* flap supervision from QM acoustic/valve-position scheduling; fail-silent on CAN FD E2E or ZCU heartbeat loss |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered** for LIN 2.2A actuator stack and end-stop calibration | Stable AUTOSAR CP R24-11 `ZCU-RR` toolchain; calibration data signed and variant-bound at boot |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `ZCU-RR` regional zone controller, rear exhaust vicinity; catalogue `ZCU` placement | Physically close to rear exhaust flap; LIN trunk length *(assumption)* <= 3 m to limit ground-offset and EMC exposure |
| SoC class | `S32K3` 32-bit automotive MCU with LIN 2.2A / CAN FD and hardware watchdog *(illustrative selection from catalogue)* | Independent eFuse feed from `ECU-EN-EFUSE`; no ASIL-D lockstep requirement for QM/ASIL-A *(illustrative pending OEM HARA)* |
| Stack | AUTOSAR Classic Platform R24-11 on `ZCU-RR`, LIN 2.2A master (19.2 kbit/s *(illustrative)*), CAN FD gateway to `ECU-PT-ECM`/`PCM` with E2E Profile 11 for short PDUs or Profile 4 for longer PDUs, UDS on DoCAN/DoIP via gateway | LIN 2.2A framing with protected identifier and checksum; E2E CRC distinct from CAN FD link CRC per [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Power / thermal envelope | 12 V nominal LV supply, 9–16 V functional range *(illustrative)*; actuator peak current <= 6 A *(assumption)*, quiescent aligned with 60–140 µA SBC standby class *(sourced class [S-32][S-33] in web-evidence)*; ambient -40..+85 deg C zone class *(illustrative)*, local exhaust-radiant hot-spot derate above 105 deg C *(illustrative)* | Must survive cold-crank hold-up floor 6 V *(illustrative)*; UN R10 / ISO 7637-2 pulses and ISO 16750-1/-2 load endurance (EMC cited separately from ISO 16750) |
| Memory / CPU budget | 16–32 KB Flash, 4–8 KB RAM for AEX partition inside `ZCU-RR` *(assumption)*; 20 ms *(illustrative)* LIN schedule slot, <= 15 percent zone CPU *(assumption)* | Static allocation, bounded position-control loop, no dynamic memory |
| Safety target | `QM` for acoustic/comfort flap scheduling; `ASIL-A` *(illustrative pending OEM HARA)* for preventing stuck-closed flap and exhaust over-temperature; safety goal FTTI 300 ms *(illustrative)* | ISO 26262-9:2018 Clause 5.4.9 / Table 1 FFI between flap safety supervision and QM drive-mode partitions; UN R154/UN R83 OBD ownership stays in `ECU-PT-ECM`/`PCM` |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-AEX` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | **Not fitted** in pure BEV (no exhaust path); catalogue entry suppressed by `REQ-PT-CFG-001` | No SWCs instantiated; `ZCU-RR` LIN trunk absent |
| `VAR-PSUV-001` (Premium SUV) | Dual exhaust flap or single bypass valve with acoustic drive-mode scheduling; LIN 2.2A actuator with position feedback *(illustrative)* | All 4 SWCs active; acoustic map and thermal inhibit from `ECU-PT-ECM`/`PCM`; OBD diagnosis proxied to emissions ECU |
| `VAR-CVAN-001` (Commercial van) | Single durability-oriented bypass valve for exhaust thermal management and DPF regeneration support *(illustrative)* | `SWC-PT-AEX-FLAPCTL`, `SWC-PT-AEX-THERMINH`, `SWC-PT-AEX-LINDIAG` active; acoustic scheduling disabled; extended thermal derate table |

**Trace:** `REQ-PT-CFG-001`..`004`, `REQ-PT-ENV-001`..`004`, `UC-AEX-01`..`06`, [web-evidence G-03](../web-evidence/01-powertrain-propulsion.md).

---
