# ECU-PT-CMU Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-cmu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-cmu.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-CMU` is the pack-mounted **cell-monitoring slave** attached to the battery module stack and reporting to the single master `ECU-PT-BMS`. Each slave uses a battery-monitor analog front end (AFE) with 7–14 differential cell-voltage channels plus NTC temperature inputs, integrated passive balancing, and an isolated differential daisy-chain serial link at 2 Mbps class with 8-bit CRC and up to 63 nodes per chain ([public cell-controller datasheet factsheet](https://www.nxp.com/docs/en/fact-sheet/MC33771C2CFS.pdf), accessed 2026-12-26). The slave count is derived as `ceil(pack series cell count / channels per AFE)`; **CAN is not the cell-monitor link** (`G-07` correction to the catalogue's "IsoSPI / daisy-chain CAN"). The AFE and CMU are **Safety Elements out of Context (SEooC)**: published devices are developed as ASIL-C qualified and can support up to ASIL-D system functions **only** when the integrator implements all Safety Manual mechanisms and satisfies assumed requirements, including freedom from interference (FFI). Independent AFE hardware OV/UV/OT comparators and a routable hardware fault pin provide a protection path that does **not** depend on CMU software or the daisy chain.

**Working concept in one paragraph.** On pack-power-up or wake from sleep, each CMU is addressed on the isolated daisy chain, verifies chain CRC and counter/loopback continuity, and begins periodic cell-voltage and temperature scans (10 ms *(illustrative)* command cadence, ADC averaging up to 256 samples *(sourced device class)*). The slave publishes cell voltages, cell/module temperatures, balancing status and AFE fault flags with 8-bit chain CRC to `ECU-PT-BMS`, which performs SOC/SOH estimation, isolation supervision and contactor control. CMU-level plausibility checks (open sense wire, shorted sense line, cell-voltage jump, temperature delta) are reported immediately so the master can enforce the goal-specific FTTI: BMS SG1 **prevent thermal runaway due to OV/UV/OC/OT = ASIL-D, FTTI <= 800 ms** and SG2 **avoid electric shock from crash/HV insulation loss = ASIL-B, FTTI <= 30 ms** ([S-06]); EU research cell thresholds give warning >60 deg C, current interrupt >65 deg C and *hardware-independent* contactor opening >70 deg C ([S-43]). Any chain CRC/counter failure, open sense wire, AFE fault-pin assertion or loss of master poll drives the fail-safe branch: inhibit balancing, assert hardware fault flag, report maximum-severity cell fault to the master and let the master/hardware path open contactors and initiate active discharge (<1 s [S-11]). The CMU has **no direct contactor, torque or charging-authority output**.

### 1.1 Placement gate G1–G5 decision for `ECU-PT-CMU`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) and [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-CMU` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Triggered.** Cell OV/UV/OT detection feeds ASIL-D thermal-runaway goal (<= 800 ms [S-06]) and independent hardware trip; galvanic barrier between pack cells and LV controller | Retain pack-mounted `EDGE-LOCAL` slave with isolated differential daisy chain, AFE hardware fault pin and independent sleep-mode monitoring |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for sensing/protection; applies only to non-safety diagnostic telemetry | No migration of cell scan to `ZCU-*` |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Not triggered** at slave level | `ECU-PT-BMS` aggregates to `ECU-PT-VCU`/`ECU-PT-TMS`; CMU only senses, balances and reports |
| `G4` | Shared / split logic with supervisor | **Triggered** at BMS master / AFE hardware boundary | Split safety responsibility: AFE hardware comparator + fault pin independent of software; BMS master owns contactors, isolation measurement (IMD) and HVIL |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered** for cell-monitor AFE SEooC, Safety Manual assumptions and balancing timer | Stable fixed AFE driver on AUTOSAR CP R24-11 master platform; SEooC-FFI evidence recorded per `HWE-CMU-001` |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL`, pack/module-mounted slave board on each battery module; `EDGE` placement | Slave count = `ceil(series cells / 7..14 channels per AFE)` *(sourced channel class)*; pack-mounted to minimise sense-wire length |
| SoC class | Battery monitor AFE with 7–14 differential cell-voltage channels, 7 GPIO/NTC inputs, coulomb-count/ADC averaging and isolated transceiver *(illustrative selection from catalogue; ASIL-C qualified device supporting ASIL-D system)* | Total cell-voltage measurement error ±3.9 mV max after aging (1.5–4.3 V cell range, -40..85 deg C); 0.8 mV at 3.3 V / 25 deg C *(sourced datasheet class)* |
| Stack | Isolated differential daisy-chain serial at 2.0 Mbps class, 8-bit CRC, up to 63 nodes per chain with loopback; 4 Mbps SPI option *(sourced device class)*; UDS diagnostics **proxied by `ECU-PT-BMS`** over CAN FD / DoIP | `G-07`: catalogue "IsoSPI / daisy-chain CAN" corrected; CAN FD appears only at the BMS master gateway, not on the cell-monitor chain |
| Power / thermal envelope | Cell-stack-derived supply 9.6–61.6 V (75 V transient) for 14-channel class *(sourced)*; 6–30 V for 6-channel class; board -40..+85 deg C *(sourced class)*, local cell hot-spot -30..+65 deg C *(illustrative)* | Standby/sleep-mode OV/UV/OT monitoring required; galvanic isolation between cell stack and LV bus per ISO 6469-1/-3 and UN R100 |
| Memory / CPU budget | AFE register/OTP configuration with fixed scan table *(assumption)*; 10 ms *(illustrative)* scan cadence; balancing duty limited by thermal budget | Static configuration only; no dynamic memory; bounded balancing timer |
| Safety target | `ASIL-D` *(illustrative pending OEM HARA)* supporting BMS SG1 thermal runaway <= 800 ms [S-06]; `ASIL-B` for SG2 electric shock <= 30 ms [S-06] | ISO 26262-9:2018 Clause 5.4.9 / Table 1 FFI between measurement/balancing and hardware fault pin; SEooC assumptions from AFE Safety Manual `(assumption)` |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation; slave count is computed per pack topology:

| Variant | `ECU-PT-CMU` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | 96–144 series cells *(illustrative)* with 1–2 CMU slaves of 7–14 channels each; passive balancing; unidirectional DC charge | All 4 SWCs active; passive bleed balancing only; NMC sample thresholds (4.20 V nominal max, 4.15 V taper, 4.25 V fault <100 ms; 50 deg C derate, 60 deg C fault <1 s; 0 deg C charge stop *(illustrative cell chemistry [S-42])*) |
| `VAR-PSUV-001` (Premium SUV) | High-energy / dual-pack, 3–6 CMU slaves *(illustrative)*, 800 V class HV bus, active or enhanced passive balancing *(illustrative)* | All 4 SWCs active; tighter cell-delta balancing window; redundant chain loopback diagnostics; UN R180 durability evidence data |
| `VAR-CVAN-001` (Commercial van) | High-cycle-count fleet pack with extended SOH emphasis and wider temperature window *(illustrative)* | All 4 SWCs active; conservative balancing duty and extended thermal derate table; depot-charge balancing profile |

**Trace:** `REQ-PT-CFG-001`..`003`, `REQ-PT-CMU-SAF-001`..`004`, `UC-CMU-01`..`07`, [web-evidence G-07](../web-evidence/01-powertrain-propulsion.md).

---
