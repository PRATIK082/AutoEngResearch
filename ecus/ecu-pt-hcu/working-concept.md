# ECU-PT-HCU Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-hcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-hcu.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-HCU` is the `EDGE-LOCAL` ASIL-D *(illustrative pending OEM HARA)* hybrid supervisory controller that arbitrates torque split between the combustion path (`ECU-PT-ECM`/`ECU-PT-PCM`), the integrated starter generator (`ECU-PT-ISG`) and the traction drive (`ECU-PT-MCU`/`ECU-PT-EAXLE`), supervises engine start/stop and e-start, enforces fuel-cut and energy limits, and allocates regenerative braking bounded by `ECU-PT-BMS` charge power limits. It is the deterministic CAN FD supervisor; `HPC-CENTRAL` energy policy is advisory and never closes the torque or restart loop.

**Working concept in one paragraph.** After authenticated boot and signed hybrid-topology binding (P0/P2/P3 or power-split), `ECU-PT-HCU` verifies E2E/SecOC freshness of pedal/VCU torque demand, BMS power limits, engine indicated torque, ISG/MCU actual torque and 12 V/HV state. In `READY_EV` and `READY_HEV`, a 10 ms *(illustrative)* split task computes combustion/electric allocation from SOC, catalyst-light-off, efficiency map, driver demand and thermal derate; a 5 ms *(illustrative)* independent torque-monitor checks total delivered torque against driver-allowed torque; a restart state machine gates e-start/crank on neutral or disengaged clutch, adequate SOC and 12 V crank guard. On split divergence, restart abort with driveline engaged, loss of BMS limits or bus staleness, the safe state is total torque zero, fuel cut, engine-stop request, ISG/MCU zero-torque command and propulsion-unavailable flag to `ECU-PT-VCU` and D2 brake control. ISO 21448:2022 SOTIF analysis covers hazards without E/E fault (inappropriate split on low adhesion or low SOC).

### 1.1 Placement gate G1–G5 decision

| Gate | Criterion ([architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-HCU` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or unintended propulsion consequence | **Triggered.** Torque split and engine restart directly influence total wheel torque and driveline safety | Retain `EDGE-LOCAL` `AURIX TC3x` with lockstep, external watchdog and CAN FD E2E/SecOC |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for split/restart; auxiliary coolant/valve I/O stays zonal | No ZCU hosting of HCU supervisory logic |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered.** Route-based energy and predictive SOC policy may run on `HPC-CENTRAL` | SOME/IP policy advisory with freshness counter; local last-valid policy fallback; no Ethernet in torque loop |
| `G4` | Shared / split logic with supervisor | **Triggered.** `ECU-PT-VCU` owns vehicle torque arbitration; `ECU-PT-HCU` splits combustion/electric within VCU cap; ESC truncation has priority | CAN FD E2E fast/slow torque semantics; explicit authority matrix vs `ECU-PT-SSS` and `ECU-PT-VCU` |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered.** Hybrid energy-management and restart algorithms are certified on fixed CP toolchain | Stable AUTOSAR CP R24-11 `EDGE-LOCAL` platform with signed calibration dataset |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL` supervisory powertrain ECU | Coordinates setpoints to local subsystem controllers, each of which enforces its own constraints *(production supervisory architecture)* |
| SoC class | `AURIX TC3x` 32-bit lockstep automotive MCU + HSM *(illustrative selection from catalogue)* | Lockstep core + external watchdog for ASIL-D; HSM for secure boot, SecOC and signed calibration |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD PT-CAN with E2E Profile 4/11 and SecOC, UDS on DoCAN/DoIP, SOME/IP advisory only ([AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf), [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26) | CP Powertrain is the AUTOSAR host for propulsion; AP Signal-to-Service bridges advisory HPC services only |
| Power / thermal envelope | 9–16 V functional LV range *(illustrative)*; 6–12 W steady *(assumption)*; -40..+105 deg C ambient class *(illustrative)* | Cold-crank hold-up on `PWR-LV-CRITICAL` to supervise restart voting; 6 V hold-up floor *(illustrative)* |
| Memory / CPU budget | 2–4 MB Flash, 256–512 KB RAM *(assumption)*; ASIL-D tasks <= 60 percent CPU load *(assumption)* | Static allocation only; 10–30 percent headroom for signed A/B calibration |
| Safety target | ASIL-D for unintended total driveline torque and unsafe restart goals *(illustrative pending OEM HARA)*; ASIL-B / QM for efficiency policy | ISO 26262-9 ASIL decomposition between split function and independent torque monitor; ISO 21448:2022 SOTIF for intended-functionality hazards |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-HCU` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | Not fitted (pure BEV); HCU functions disabled by signed variant data | No active HCU SWCs; `ECU-PT-VCU` + `ECU-PT-MCU`/`ECU-PT-EAXLE` own split |
| `VAR-PSUV-001` (Premium SUV) | P2/P3 plug-in hybrid with e-start ISG, dual-motor eAxle, engine/ISG/MCU split, V2G-aware SOC policy | All 5 SWCs active; three-level torque monitor, P2/P3 restart interlocks, MACsec-protected HPC advisory link |
| `VAR-CVAN-001` (Commercial van) | Mild hybrid / diesel-electric fleet duty cycle with stop-start fuel savings and UN R83/R154 OBD coordination | All 5 SWCs active; extended catalyst-thermal restart inhibit, 12 V crank-guard emphasis, fleet service diagnostics |

**Trace:** `REQ-PT-CFG-002`, `REQ-PT-CFG-005`, `REQ-PT-DIA-004`, `UC-PT-04`, `UC-PT-08`, `UC-PT-12`.

---
