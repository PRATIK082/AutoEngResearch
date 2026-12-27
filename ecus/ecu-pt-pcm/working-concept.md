# ECU-PT-PCM Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-pcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-pcm.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-PCM` is the selectable merged `EDGE-LOCAL` powertrain controller replacing separate `ECU-PT-ECM` and `ECU-PT-TCM` on a single `AURIX TC4x` multicore MCU with one HSM and one system-basis chip (`REQ-PT-CFG-004`). It unifies air-path/ignition/fuel-quantity control, transmission shift and hydraulic pressure control, and a single Continuous Torque Monitor (CTM) that supervises total demanded versus actual driveline torque across both combustion and transmission paths. The central engineering constraint is **freedom from interference (FFI)** between ASIL-D real-time torque/clutch partitions and QM/ASIL-B diagnostics, OBD readiness, calibration and OTA partitions sharing the same silicon, memory, clock and power supply.

**Working concept in one paragraph.** After authenticated boot, signed variant binding and MPU partition setup, `ECU-PT-PCM` initialises crank/cam and shaft-speed acquisition, injector/ignition and solenoid pre-drivers, and the E2E/SecOC communication stack. In `READY`, a 2 ms *(illustrative)* crank-synchronous task computes engine indicated torque and fast-path ignition intervention; a 10 ms *(illustrative)* shift/air-path task coordinates boost, throttle and gear changes through `UnifiedTorque_SW`; a 5 ms *(illustrative)* independent CTM compares driver-allowed torque against an engine-inertia-derived torque estimate and clutch state. On divergence, tie-up, crank-sensor loss or FFI violation, the dual-inverted torque/shut-off path commands fuel/ignition cut plus clutch-open neutral, and emits the propulsion-unavailable flag to `ECU-PT-VCU` and D2 brake control. OBD monitoring and MIL logic remain consolidated in the homologated PCM per UN R154 / UN R83.

### 1.1 Placement gate G1–G5 decision

| Gate | Criterion ([architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-PCM` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or unintended propulsion consequence | **Triggered.** Combined engine torque and clutch engagement can cause unintended acceleration or driveline lock | Retain `EDGE-LOCAL` `AURIX TC4x` with lockstep, hardware shutdown path, external watchdog and crank hold-up |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for core loops; auxiliary boost/EGR/DEF actuators remain zonal via `ZCU-FR`/`ZCU-RR` with OBD ownership in PCM | ZCU hosts passive-safe drivers only; PCM retains homologated OBD monitoring |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered** for fleet shift/thermal policy | `HPC-CENTRAL` advisory only; no Ethernet in the merged torque loop |
| `G4` | Shared / split logic with supervisor | **Triggered.** `ECU-PT-VCU` arbitrates vehicle torque, `ECU-CH-ESC` truncates stability torque, PCM executes fast/slow path | CAN FD E2E fast/slow torque semantics per AUTOSAR `CP_EXP_AIPowertrain`; ESC precedence |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered.** Diesel/gasoline combustion and transmission algorithms are certified on fixed CP toolchains | Keep on stable AUTOSAR CP R24-11 `EDGE-LOCAL` platform; separate QM calibration/OBD by MPU |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL`, powertrain-mounted merged ECU with single HSM, PMIC/SBC and CAN FD wake-up | Production engine-management SBCs integrate buck/boost pre-regulation, tracking 5 V/3.3 V rails, CAN FD wake-up, VRS interfaces, injector/ignition pre-drivers and watchdog in one AEC-Q100 package; ~5 W at 14 V without loads and ~140 W with loads for an 8-cylinder diesel ECU *(source-quoted motorsport derivative)*, accessed 2026-12-26 |
| SoC class | `AURIX TC4x` multicore lockstep automotive MCU + HSM *(illustrative selection from catalogue)* | Core/core and memory-protection partitioning support ASIL-D/QM coexistence per ISO 26262-9 Clause 6 |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD PT-CAN with E2E Profile 4/11 and SecOC, UDS on DoCAN/DoIP, XCP/CCP bench calibration locked in `READY`, CP `EXP_AIPowertrain` fast/slow torque objects ([AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf), accessed 2026-12-26) | Internal torque arbitration is OEM-specific; standard defines only interface objects |
| Power / thermal envelope | 9–16 V functional LV range *(illustrative)*; 6–18 W steady without actuator loads, up to 140 W with injector/ignition/solenoid loads *(source-quoted product envelope)*; -40..+105 deg C ambient class *(illustrative)* | SBC standby current 60–140 microamp at room/high temperature *(source-quoted)* versus 2–5 mA illustrative catalogue quiescent — re-baseline in `STP-PCM-005` |
| Memory / CPU budget | 4–8 MB Flash, 512 KB–1 MB RAM *(assumption)*; ASIL-D tasks <= 60 percent CPU load *(assumption)* | Static allocation only; dual A/B calibration slots with anti-rollback counter; MPU enforces QM isolation |
| Safety target | ASIL-D for unintended torque and clutch tie-up goals *(illustrative pending OEM HARA)*; QM for OBD/diagnostics | ISO 26262-9 ASIL decomposition and DFA on shared PMIC/clock/HSM are mandatory for merged ECU |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-PCM` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | Not fitted; BEV uses `ECU-PT-VCU` + `ECU-PT-MCU`/`ECU-PT-EAXLE` | All PCM SWCs disabled by signed variant configuration |
| `VAR-PSUV-001` (Premium SUV) | Hybrid PHEV merged PCM with e-start coordination to `ECU-PT-HCU`/`ECU-PT-ISG`, torque-converter lock-up and MACsec-protected SOME/IP advisory channel | All 5 SWCs active; CTM covers combined combustion + electric driveline torque |
| `VAR-CVAN-001` (Commercial van) | Diesel merged PCM with UN R83/R154 OBD and UN R180 OBM data access, fleet service diagnostics, zonal boost/EGR/SCR auxiliaries | All 5 SWCs active; heavy-duty ATF thermal derate, IUPR and OBM readiness counters |

**Trace:** `REQ-PT-CFG-003`, `REQ-PT-CFG-004`, `REQ-PT-DIA-004`, `UC-PT-04`, `UC-PT-05`, `UC-PT-12`.

---
