# ECU-PT-FIC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fic.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-FIC` is the standalone `EDGE-LOCAL` ASIL-D *(illustrative pending OEM HARA)* crank-synchronous fuel-injection controller: peak-and-hold injector current driving, fuel-rail pressure regulation, per-cylinder injection timing/duration, injector electrical diagnostics and an independent dual-inverted fuel-cut path. In series passenger-car ICE derivatives, injection and ignition pre-drivers are normally integrated into `ECU-PT-ECM`/`ECU-PT-PCM`; standalone `ECU-PT-FIC` is retained only where its function is not absorbed into `ECM`/`PCM` (`REQ-PT-CFG-005`), for example motorsport, aftermarket or a redundant safety fuel-cut variant (web-evidence gap G-02).

**Working concept in one paragraph.** After authenticated boot and signed variant binding (cylinder count, injector type, rail pressure class), `ECU-PT-FIC` verifies crank/cam synchronisation, rail-pressure sensor plausibility, injector current read-back and CAN FD E2E/SecOC freshness of torque/fuel requests from `ECU-PT-ECM`/`ECU-PT-PCM` and `ECU-PT-VCU`. In `INJECT_ACTIVE`, a 1 ms *(illustrative)* crank-angle-synchronous task schedules injection events and peak-and-hold current profiles; a 10 ms *(illustrative)* rail task closes the high-pressure pump metering loop; an independent 2 ms *(illustrative)* fuel-cut supervisor monitors rail overpressure, stuck-injector current, crash/rollover cut requests and ASIL-D torque-zero requests. On violation it drives the dual-inverted injector enable low, commands rail metering to safe default and pump demand off, and emits a fuel-cut confirmation plus propulsion-unavailable flag to `ECU-PT-ECM`/`ECU-PT-VCU`. Emissions OBD fuel-system monitoring and MIL remain owned by the homologated `ECM`/`PCM` per UN R154 Annex C5.

### 1.1 Placement gate G1–G5 decision

| Gate | Criterion ([architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-FIC` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or unintended torque/fire consequence | **Triggered.** Injection timing at crank-angle resolution and stuck-injector/runaway-rail hazards cannot be scheduled on a zone bus | Retain `EDGE-LOCAL` `AURIX TC3x` with lockstep, hardware dual-inverted injector-disable path and crank hold-up |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for injection; low-pressure fuel pump/lift pump in `ZCU-RL` is a separate `ECU-PT-FUEL` function | No ZCU hosting of injection timing or fuel-cut authority |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Not triggered** for injection timing; fleet fuel-policy optimisation stays in `ECU-PT-ECM`/`HPC-CENTRAL` | No Ethernet in injection or shut-off path |
| `G4` | Shared / split logic with supervisor | **Triggered.** `ECU-PT-ECM`/`ECU-PT-PCM` owns homologated OBD/MIL and torque indication; `ECU-PT-FIC` executes injection and independent cut | CAN FD E2E/SecOC torque/fuel request; hardwired dual-channel crash/fuel-cut input |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered.** Peak-and-hold injector drivers and crank-synchronous timing are certified on fixed CP toolchain | Stable AUTOSAR CP R24-11 `EDGE-LOCAL` platform with signed calibration |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL` engine-bay injection controller with integrated peak-and-hold injector pre-drivers | Production engine-management SBCs combine buck/boost pre-regulation, VRS crank/cam interfaces, injector/ignition pre-drivers, CAN FD wake-up and watchdog in a single AEC-Q100 package; a production 12-cylinder gasoline ECU quotes 8 peak-and-hold injection stages, 6.5–18 V operating range and ~10 W at 14 V without loads *(source-quoted)* |
| SoC class | `AURIX TC3x` 32-bit lockstep automotive MCU + HSM *(illustrative selection from catalogue)* | Lockstep core + external watchdog for ASIL-D; HSM for secure boot, SecOC and signed injector/rail calibration |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD PT-CAN with E2E Profile 4/11 and SecOC, UDS on DoCAN/DoIP, CP `EXP_AIPowertrain` torque interface, XCP/CCP bench calibration locked in `READY` ([AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf), accessed 2026-12-26) | Internal injection quantity mapping is OEM/supplier-specific; ISO 15031-5 / SAE J1979 OBD overlay for ICE derivatives |
| Power / thermal envelope | 6.5–18 V operating range *(source-quoted product envelope)*; ~10 W without injector loads, up to ~140 W with injector/ignition loads at 14 V *(source-quoted)*; -40..+105 deg C ambient class *(illustrative)*, injector driver junction up to 150 deg C *(assumption)* | Cold-crank dip hold-up on `PWR-LV-CRITICAL`; high-current injector peak phase requires local bulk capacitance |
| Memory / CPU budget | 2–4 MB Flash, 256–512 KB RAM *(assumption)*; ASIL-D tasks <= 60 percent CPU load *(assumption)* | Static allocation only; no dynamic memory in ASIL-D partition; signed A/B calibration slots |
| Safety target | ASIL-D for unintended fuel delivery / rail overpressure / failure to cut fuel *(illustrative pending OEM HARA)*; QM for economy fuel-cut | ISO 26262-9 ASIL decomposition between injection function and independent fuel-cut monitor; OBD fuel monitoring stays with homologated `ECM`/`PCM` |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-FIC` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | Not fitted; FIC disabled by signed variant configuration | No active FIC SWCs |
| `VAR-PSUV-001` (Premium SUV) | Optional standalone safety fuel-cut and direct-injection controller only when `ECM`/`PCM` does not absorb injection (`REQ-PT-CFG-005`) | All 4 SWCs active; high-pressure gasoline direct injection, independent crash cut, hybrid restart fuel-enable interlock |
| `VAR-CVAN-001` (Commercial van) | Diesel common-rail injection with UN R83/R154 fuel-system OBD monitoring and UN R180 OBM data mirrored to homologous `ECM`/`PCM` | All 4 SWCs active; multi-pulse injection, rail pressure regulator, injector compensation maps, fleet service diagnostics |

**Trace:** `REQ-PT-CFG-003`, `REQ-PT-CFG-005`, `REQ-PT-DIA-004`, `UC-PT-04`, `UC-PT-10`, `UC-PT-12`.

---
