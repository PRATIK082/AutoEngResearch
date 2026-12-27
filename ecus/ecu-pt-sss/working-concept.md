# ECU-PT-SSS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-sss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-sss.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-SSS` is the **EDGE-LOCAL** start-stop supervisor for ICE and hybrid variants. It decides when the combustion engine may be auto-stopped at standstill and when it must be reliably restarted, commanding the starter relay or 48 V belt-driven starter-generator crank path while coordinating fuel-cut, ignition, clutch/gear state, 12 V supply guard and brake/vacuum availability with `ECU-PT-ECM`, `ECU-PT-HCU`, `ECU-PT-VCU` and `ECU-CH-ESC`. Per catalogue §2 and domain gap `G-01`, `SSS` is a **merged/derived variant**: in many series passenger-car platforms its functions are absorbed into `ECU-PT-ECM` or `ECU-PT-HCU`; the standalone `ECU-PT-SSS` ID is instantiated only where a dedicated safety supervisor is required *(illustrative merge policy per `REQ-PT-CFG-005`)*.

**Working concept in one paragraph.** On `IG_ON`, the SSS performs authenticated secure boot and signed variant binding, then verifies the crank-permit envelope: standstill, brake pedal applied, gear neutral or clutch disengaged, hood/door closed, engine and catalyst temperature above minimum, `ECU-PT-BMS` SOC (hybrid) and 12 V supply above crank guard, no active ASIL-D propulsion/HV fault and E2E-fresh `ECU-PT-ECM` status. During `AUTO_STOP`, fuel and ignition are cut by `ECU-PT-ECM` with starter relay open; SSS supervises stop duration and restarts immediately on driver torque demand, low battery, brake-vacuum depletion or HVAC/defrost demand. Crank is executed through a dual-channel safety enable with independent relay read-back; a crank timeout or failed combustion escalation triggers **restart recovery** (starter cool-down, relay open, `LIMP_HOME`, torque cap) without ever creating unintended drive torque. No SOME/IP message may initiate or inhibit a crank (`G-11`); all crank/abort handshakes ride E2E/SecOC-protected CAN FD and hard-wired enable lines. 48 V BSG crank power stages are low-voltage MOS, **not** SiC (`G-06`).

### 1.1 Placement gate G1–G5 decision for `ECU-PT-SSS`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-SSS` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Triggered for restart-inhibit and unintended-crank prevention.** Failure to inhibit crank in gear or failure to restart on brake-demand creates direct safety hazard; relay drive and pedal/brake gating must not depend on bus scheduling | Retain on `EDGE-LOCAL` `AURIX TC3x`-class MCU with independent supply, external watchdog, dual-channel starter enable and hard-wired read-back |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for crank safety; applies only to non-safety stop/start HMI status | No migration to `ZCU` |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered.** Predictive stop/start comfort policy may come from `HPC-CENTRAL` as advisory only | `HPC` may advise stop-request deferral but never command crank or override safety guards |
| `G4` | Shared / split logic with supervisor | **Triggered.** `ECM` owns combustion and fuel-cut; `HCU` owns hybrid split; `SSS` owns crank-guarantee arbitration | Explicit handoff contracts; `ECM`/`VCU` retain final torque-zero safe state |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered.** Crank-synchronisation and starter thermal model are supplier-calibrated on fixed CP toolchain | Keep on stable AUTOSAR CP R24-11 `EDGE-LOCAL` platform; isolate QM diagnostics by FFI |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL` dedicated module or fused into `ECM`/`HCU` per `REQ-PT-CFG-005` | Baseline catalogue `USER-10`; standalone variant assumed for ASIL-D supervision |
| SoC class | `AURIX TC3x`-class 32-bit lockstep automotive MCU with HSM and external watchdog *(illustrative selection from catalogue)* | Lockstep core + PMIC voltage monitor for ASIL-D *(illustrative pending OEM HARA)* |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD PT-CAN with E2E Profile 4 (long PDU) / Profile 11 (8-byte PDU) and SecOC, UDS on DoCAN routed via `ECU-NW-CGW` | E2E profile selected per PDU per [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Power / thermal envelope | 12 V nominal, functional down to 6 V during crank dip *(illustrative; cf. G-14)*; 2–6 W steady *(assumption)*; 105 deg C under-hood ambient class *(illustrative)* | Hold-up capacitance for `PWR-LV-CRITICAL`; starter solenoid inrush is switched externally, not through MCU |
| Memory / CPU budget | 1–2 MB Flash, 128–256 KB RAM *(assumption)*; ASIL-D task set <= 40 percent CPU at 10 ms cycle *(assumption)*; 10–30 percent headroom for A/B OTA slots | Static allocation only; no dynamic memory in ASIL-D partition |
| Safety target | ASIL-D *(illustrative pending OEM HARA)* for unintended crank-in-gear and loss-of-restart-on-demand; QM for comfort stop-request deferral | ISO 26262-3 assigns ASIL to safety goals, not to product labels (G-01); goal-to-ASIL-to-FTTI matrix required before release |

### 1.3 Variant applicability

| Variant | `ECU-PT-SSS` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | **Not instantiated.** No combustion engine auto-stop/restart | All 4 SWCs inactive; `ECU-PT-HCU` and `ECU-PT-VCU` manage EV drive readiness |
| `VAR-PSUV-001` (Premium SUV) | Hybrid with 48 V BSG restart, engine auto-stop in hybrid EV drive, predictive HPC stop-request advisory *(illustrative)* | All 4 SWCs active; 48 V BSG crank map (low-voltage MOS, **no SiC** per G-06), SOC and HVIL restart guards |
| `VAR-CVAN-001` (Commercial van) | 12 V conventional starter with high cyclic durability, long idle OBD/OBM constraints and fleet service diagnostics *(illustrative)* | All 4 SWCs active or merged into `ECU-PT-ECM` per `REQ-PT-CFG-005`; starter cool-down and battery-state guard emphasis |

**Trace:** `REQ-PT-SSS-CFG-001`..`003`, `REQ-PT-CFG-005`, `UC-PT-04`, `UC-PT-11`, `UC-PT-12`.

---
