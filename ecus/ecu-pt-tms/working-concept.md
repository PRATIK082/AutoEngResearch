# ECU-PT-TMS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tms.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-TMS` is the **single supervisory thermal-policy arbitrator** for battery, inverter, powertrain and cabin heat demand on an `HPC-CENTRAL` partition. It resolves web-evidence gap `G-04` by explicitly **deduplicating against the D6 local loop owners**: `ECU-EN-TSUP` (thermal supervisory assist), `ECU-EN-BTHERM` (battery thermal), `ECU-EN-CTHERM` (coolant temperature), `ECU-EN-COOLP` (coolant pump/valve loop closure), `ECU-EN-HEAT` (heat pump) and `ECU-PT-ECM` (engine cooling loop). Production cooling loops close locally; `ECU-PT-TMS` therefore owns **policy arbitration and target setpoints only**, never the pump/fan/valve closed-loop actuator control and never ASIL-D torque or contactor limiting. `ECU-PT-BMS`, `ECU-PT-MCU` and `ECU-PT-ECM` retain final local ASIL-D/ASIL-B thermal derate and HV safe-state authority even when `HPC-CENTRAL` is unavailable.

**Working concept in one paragraph.** `ECU-PT-TMS` ingests temperature, coolant-flow and power-limit state over CAN FD from `ECU-PT-BMS`, `ECU-PT-MCU`, `ECU-PT-ECM` and D6 local thermal controllers, plus cabin/comfort requests via SOME/IP services `PT.TmsSetpoints` and `PT.EnergyPolicy` on the MACsec-protected supervisory backbone. A deterministic policy solver ranks **battery-first** safety-relevant thermal demand ahead of inverter, powertrain and cabin comfort, computes target coolant temperatures, pump/fan/valve setpoints and non-safety thermal derate *advisories*, and publishes them with application-level freshness counters. Each local controller compares the advisory against its own hard thermal envelope and closes its local loop. On HPC policy timeout *(illustrative 50 ms)*, MACsec authentication failure, solver divergence or partition reset, `ECU-PT-TMS` emits `TmsPolicyTimeout` and every local controller falls back to its **local safe cooling demand** (pump/fan at minimum safe duty, battery-first derate in `ECU-PT-BMS`, inverter cap in `ECU-PT-MCU`), without removing drive torque or opening contactors. No SOME/IP message may close a torque, HVIL or cooling-safety loop (`G-11`, `G-15`).

### 1.1 Placement gate G1–G5 decision for `ECU-PT-TMS`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-TMS` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Not triggered.** Cell overtemperature hardware trip and inverter thermal shutdown are owned locally by `ECU-PT-BMS` / `ECU-PT-MCU` with independent hardware paths | No safety actuator loop on `HPC-CENTRAL` |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not primary.** Pump/fan/valve I/O is D6 and zonal-local | No zonal actuator ownership |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Triggered.** Battery, powertrain, cabin and predictive route/energy state are needed for heat-pump and coolant-path optimisation | Host policy solver on `HPC-CENTRAL` ASIL-B/QM partition with bounded CPU budget |
| `G4` | Shared / split logic with supervisor | **Triggered.** Split between HPC policy advisory and local ASIL-D/B thermal enforcement (`BMS`, `MCU`, `ECM`, D6) | Explicit authority matrix (Section 5.3); local fallback mandatory |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Not triggered** for policy layer; cell thermal models stay in `BMS`/`ECU-EN-BTHERM` | Policy solver may be OTA-updated with A/B rollback under UN R156 |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `HPC-CENTRAL`, isolated ASIL-B/QM container with MACsec Ethernet and CAN FD gateway access | Baseline catalogue `USER-09`; shares HPC with `HPC-CENTRAL` dossier ([hpc-central.md](./hpc-central.md)) |
| SoC class | `S32G`/HPC-class automotive compute partition with lockstep safety island option, HSM and TSN/1000BASE-T1 MAC *(illustrative selection from catalogue)* | HSM for MACsec key storage and signed policy image verification |
| Stack | AUTOSAR Adaptive Platform R24-11 `ara::com` SOME/IP + SOME/IP-SD, Signal-to-Service Translation to CAN FD CP signals, MACsec on backbone, UDS over DoIP via `ECU-NW-DIAG` | SOME/IP + Signal-to-Service is supervisory only [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), accessed 2026-12-26 |
| Power / thermal envelope | HPC partition budget *(assumption)*: <= 10 W incremental policy solve, partition CPU <= 20 percent of allocated core; ambient 85 deg C class *(illustrative)* | Thermal policy must not add cooling load to the HPC itself |
| Memory / CPU budget | 16–64 MB partition RAM *(assumption)*; A/B policy image slots with anti-rollback counter per UN R156 | Static worker pool; no unbounded prediction horizon |
| Safety target | ASIL-B *(illustrative pending OEM HARA)* for supervisory policy advisory; QM for comfort optimisation; **no ASIL-D safety goal allocated to `ECU-PT-TMS`** | ISO 26262-3 goal-derived allocation (G-01); local `BMS`/`MCU` own thermal safety goals |

### 1.3 Variant applicability

| Variant | `ECU-PT-TMS` configuration *(assumption)* | Active SWC set and local loop owners |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | Battery-first coolant loop with single pump and chiller; cabin heating via PTC/heat pump *(illustrative)* | All 4 policy SWCs active; `ECU-EN-BTHERM` + `ECU-EN-COOLP` close battery loop; `ECU-PT-BMS` owns derate |
| `VAR-PSUV-001` (Premium SUV) | Dual-loop battery + powertrain with 3-way valve, heat pump, predictive cabin preconditioning and MACsec SOME/IP backbone *(illustrative)* | All 4 SWCs active; `ECU-EN-TSUP` acts as D6 supervisor/executor of HPC policy, never a second independent arbitrator |
| `VAR-CVAN-001` (Commercial van) | Engine-cooling plus battery/mild-hybrid loop, depot preconditioning and fleet thermal logging *(illustrative)* | All 4 SWCs active with engine-cooling priority map; `ECU-PT-ECM` owns engine fan/thermostat loop |

**Trace:** `REQ-PT-TMS-CFG-001`..`003`, `REQ-PT-FUN-008`, `REQ-PT-IF-006`, `UC-PT-08`, `UC-PT-11`, `UC-PT-12`.

---
