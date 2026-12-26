# D1 — Powertrain & Propulsion Domain V-Model Specification

**Level:** `DOM` / `SYS.1` / `SYS.2` / `HWE` / `SWE.1` / `SWE.2` / `SWE.3` / `SWE.4`  
**Status:** Approved — domain baseline; ECU-specific HARA and calibration targets remain open (see `## Reality Cross-Check`)  
**Branch / date:** `research/domain-ecu-vmodel-deep-research`, 2026-12-26  
**Scope:** All 20 canonical `ECU-PT-*` IDs from [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §2, with the physical baseline from [01-powertrain-propulsion.md](../../01c-sdv-zonal-architecture/domains/01-powertrain-propulsion.md).  
**Governing documents:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [ADR-005](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md), [01d README](../README.md).  
**Toolchain (plain-code references; local-only):** GitHub Spec Kit `specify` 1.5.1 plus `spec-kit-v-model` v0.7.2 extension, using the `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` ID schema, `**Status**: Approved` gates, `Implements`-directive guard and bidirectional trace matrix.

All numeric thresholds, ASIL assignments, FTTI values, bus cycles, currents, power figures and temperatures not directly quoted from a cited standard are *(illustrative)* or *(assumption)* pending OEM HARA, supplier datasheets and vehicle calibration. D1 is a deterministic torque and high-voltage (HV) safety core: no ZCU or central HPC scheduler is granted propulsion authority.

---

## 1. Scope, variant envelope and placement gates

The domain covers ICE, HEV/PHEV, BEV and SDV zonal derivatives. `VAR-CEV-001` (Compact EV), `VAR-PSUV-001` (Premium SUV) and `VAR-CVAN-001` (Commercial van) are defined in [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and select a subset of the 20 canonical IDs; no single vehicle implements all 20 simultaneously.

| Variant | D1 propulsion posture *(assumption)* | Representative active subset | Key D1 constraints |
|---|---|---|---|
| `VAR-CEV-001` | Single-motor BEV, front or rear eAxle, compact HV pack, entry zonal gateways | `VCU`, `BMS`, `CMU`, `HV-JB`, `MCU`, `TMS`, `AEX`, plus `ZCU` I/O aggregation | Cost and quiescent-current bound; ASIL-D torque/HV core stays `EDGE-LOCAL` |
| `VAR-PSUV-001` | Dual-motor eAxle, AWD torque vectoring, hybrid option, redundant Ethernet and TSN backbone | `VCU`, `EAXLE`, `AWD`, `BMS`, `CMU`, `HV-JB`, `MCU`, `HCU`, `ISG`, `TMS`, `TC`, `EGR`, `SCR`, `AEX`, `FUEL` | Highest feature integration; MACsec on backbone; HPC energy policy with local fallback |
| `VAR-CVAN-001` | ICE or mild-hybrid fleet duty cycle, serviceability emphasis, CAN FD/LIN heavy, optional single zone node | `VCU`, `ECM`, `FIC`, `TCM`, `SSS`, `TC`, `EGR`, `SCR`, `AEX`, `FUEL`, `TMS` | UN R83/R154 OBD and durability compliance; long idle and parked-energy budget |

Placement gates G1–G5 (from the [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md)) applied to D1:

| Gate | Criterion | D1 consequence |
|---|---|---|
| `G1` | Hard real-time or ASIL-D safety loop with FTTI below 20 ms *(illustrative)* or HV isolation consequence | Retain on `EDGE-LOCAL` MCU with independent supply, hardware watchdog and dedicated HVIL path (`VCU`, `BMS`, `CMU`, `HV-JB`, `MCU`, `EAXLE`, `ISG`, `AWD`, `ECM`, `TCM`, `PCM`, `FIC`, `SSS`, `HCU`) |
| `G2` | Regional actuator/sensor I/O with 50–300 ms response tolerance *(illustrative)* and QM/ASIL-B consequence | Migrate to `ZCU-FR` / `ZCU-RL` / `ZCU-RR` with heartbeat and passive-safe outputs (`TC`, `EGR`, `SCR`, `AEX`, `FUEL`) |
| `G3` | Cross-domain optimisation needing vehicle-wide state rather than deterministic closed loop | Host on `HPC-CENTRAL` partition with bounded CPU budget and local fallback (`ECU-PT-TMS`) |
| `G4` | Shared / split logic across primary edge controller and supervisor | `VCU` primary ASIL-D arbiter; `HPC-CENTRAL` policy and `EAXLE` plausibility supervisor; no Ethernet in the safety torque loop |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | Keep engine, injection, transmission and inverter control SWCs on certified `EDGE-LOCAL` CP platforms (`ECM`, `TCM`, `PCM`, `FIC`, `MCU`) |

---

## 2. Use-Case Catalogue (UC-PT-01..UC-PT-13)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Traced IDs / variants |
|---|---|---|---|---|---|---|
| `UC-PT-01` Driver torque demand and plausibility | Driver, dual pedal sensors | Pedal travel changes in `DRIVE` | `READY`, HVIL closed, dual pedal channels initialised, E2E counters aligned | E2E-protected torque request issued to `MCU`/`EAXLE`/`ECM`/`ISG`; actual torque tracked | Torque zero, `LIMP_HOME` or `HV_FAULT_SAFE`, `P1Axx` freeze frame | `VCU`, `MCU`, `EAXLE`, `ECM`; all variants |
| `UC-PT-02` HV energisation and precharge | Driver, `BMS` | IG_ON / PEPS start request | `LV_BOOT` secure boot done, HVIL closed, IMD resistance above limit *(illustrative)* | Main contactors closed after DC-link convergence, `READY` entered | Contactors open, active discharge, `HV_FAULT_SAFE`, `P0AA6` | `BMS`, `CMU`, `HV-JB`, `MCU`; `VAR-CEV-001`, `VAR-PSUV-001` |
| `UC-PT-03` Regenerative braking and friction blend | Driver, `ESC` / brake ECUs | Deceleration demand with positive BMS charge power limit | `READY` or `DRIVE`, battery charge limit > 0, ESC stability margin valid | Regen torque split with friction blending via D2; SOC increases | Regen inhibited, friction-only braking, propulsion unavailable flag to D2 | `VCU`, `BMS`, `MCU`, `EAXLE`; `VAR-CEV-001`, `VAR-PSUV-001` |
| `UC-PT-04` Engine start, stop and restart | Driver, `SSS` / `HCU` | Stop threshold at standstill or restart demand | Gear neutral or clutch disengaged, SOC and 12 V voltage above crank guard *(illustrative)* | Engine stopped or cranked and resumed; fuel-cut respected | Crank abort, starter relay open, `LIMP_HOME`, torque cap | `SSS`, `HCU`, `ISG`, `ECM`, `FIC`; `VAR-CVAN-001`, `VAR-PSUV-001` |
| `UC-PT-05` Transmission shift and clutch protection | Driver, `TCM` | Shift map threshold or manual selector change | `READY`, clutch/hydraulic pressure sensors valid, engine torque intervention negotiated | Gear engaged, clutch temperature and slip within calibrated envelope *(illustrative)* | Torque intervention, fixed gear, `LIMP_HOME`, clutch overheat DTC | `TCM`, `PCM`, `ECM`, `VCU`; `VAR-CVAN-001`, `VAR-PSUV-001` |
| `UC-PT-06` Cell monitoring, SOC/SOH and power limits | `CMU`, `BMS` | Periodic pack scan (10–50 ms *(illustrative)*) | Daisy-chain intact, cell voltage/temperature plausibility OK | SOC/SOH estimate, charge/discharge power limits broadcast with E2E | Charge/discharge inhibit, contactor open, `P0A80`, `P0AA6` | `CMU`, `BMS`, `TMS`; electrified variants |
| `UC-PT-07` Plug-in charging and bidirectional energy handshake | Charging station, `BMS`, ISO 15118 gate | Plug connected and TLS/PKI handshake initiated | HVIL closed, insulation OK, TLS certificate chain valid (ISO 15118-20) | Authorised charge or V2L/V2G session bounded by BMS limits | Charging stopped, contactors open, security event logged | `BMS`, `HV-JB`, `CMU`, `TMS`; `VAR-CEV-001`, `VAR-PSUV-001` |
| `UC-PT-08` Thermal conditioning and power derate | `TMS`, `HPC-CENTRAL` | Coolant or cell temperature exceeds setpoint *(illustrative)* | Pump/fan/valve feedback available; thermal model initialised | Pump/fan/valve setpoints applied; BMS/MCU/ECM power caps updated | Battery-first power cap then safe stop with driver warning | `TMS`, `BMS`, `MCU`, `EAXLE`, `ECM`; all variants |
| `UC-PT-09` AWD coupling and torque vectoring | Driver, `VCU`, yaw/IMU input | Wheel-slip or yaw-rate deviation | `READY`, yaw-rate/IMU E2E fresh, coupling clutch temperature valid | Front/rear and left/right torque split applied within stability envelope | Clutch open or neutral split, torque derate, `U0100` if bus lost | `AWD`, `EAXLE`, `VCU`; `VAR-PSUV-001` |
| `UC-PT-10` Zonal auxiliary actuation and zone failover | `ZCU-FR/RL/RR`, `ECM` | Boost, EGR, DEF dosing, flap or fuel pressure demand | ZCU heartbeat fresh, actuator position feedback plausible | Wastegate/VNT, EGR valve, DEF dosing, flap and pump at commanded position | Auxiliaries passive-safe, `ECM` torque derate, DTC `P0299`/`P0401`/`P20EE` | `TC`, `EGR`, `SCR`, `AEX`, `FUEL`, `ECM`; ICE/HEV variants |
| `UC-PT-11` Cold-crank low-voltage dip and LV recovery | Power supply eFuse, all `EDGE-LOCAL` D1 | Crank dip or 12 V jump-start | `PWR-LV-CRITICAL` rail monitored; non-critical loads schedulable for shedding | Auxiliary loads shed, D1 MCUs stay alive, post-recovery boot self-tests pass | Torque inhibit and contactor hold-open until supply and isolation verify | All `EDGE-LOCAL` IDs, `VCU`, `BMS`; all variants |
| `UC-PT-12` Workshop diagnostics, signed calibration and OTA A/B rollback | Authorised tester, OTA backend | UDS session `0x10 0x03` or signed update package | HV de-energised for pyro/contactor routines; SecurityAccess/SecureAccess passed | `0x22`/`0x2E`/`0x31` services completed; A/B slot activated with anti-rollback counter | Revert to last known-good slot, propulsion inhibited until torque/BMS maps verify | All 20 IDs; all variants |
| `UC-PT-13` Cyber incident containment on PT-CAN or service bus | Security monitor, gateway | SecOC/MACsec freshness failure or IDS alert | HSM keys provisioned, freshness counters synchronised | Unauthenticated frames rejected, session keys rotated, security DTC latched | Fail-silent at gateway, HV enable inhibited by `BMS`, audit log stored | `VCU`, `BMS`, `HV-JB`, `MCU`; `VAR-PSUV-001`, `VAR-CVAN-001` |

---

## 3. Mandatory Requirement Types (8 Structured Groups, 52 rows)

Each row uses the eight-column record format of the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), with `Source / Trace to existing ID` citing canonical `ECU-PT-*` IDs from the [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md).

### 3.1 Functional requirements (`REQ-PT-FUN-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FUN-001` | `SYS.2` / `SWE.1` | `ECU-PT-VCU` shall compute driver wheel torque from dual redundant pedal channels and issue E2E-protected commands to `MCU`, `EAXLE`, `ECM` and `ISG` | Prevent single-channel stuck-pedal unintended acceleration | ASIL-D *(illustrative)* / P0 | `ECU-PT-VCU`; `ECU-PT-MCU` | `STP-PT-001`, `ITP-PT-001`, `UTP-PT-001` | `UC-PT-01`, `UC-PT-03` |
| `REQ-PT-FUN-002` | `SYS.2` | `ECU-PT-VCU` shall cap torque by the minimum of BMS discharge power limit, ESC stability truncation and thermal/HPC energy policy | Single arbitration point prevents conflicting propulsion authority | ASIL-D *(illustrative)* / P0 | `ECU-PT-VCU`; `ECU-PT-BMS` | `STP-PT-001`, `ATP-PT-001` | `UC-PT-01`, `UC-PT-03`, `UC-PT-08` |
| `REQ-PT-FUN-003` | `SYS.2` / `SWE.1` | `ECU-PT-BMS` and `ECU-PT-HV-JB` shall verify HVIL continuity, insulation resistance and precharge DC-link convergence before closing main contactors | HV energisation must not proceed on an unsafe HV bus | ASIL-D *(illustrative)* / P0 | `ECU-PT-BMS`; `ECU-PT-HV-JB` | `STP-PT-002`, `ITP-PT-002` | `UC-PT-02`, `UC-PT-07` |
| `REQ-PT-FUN-004` | `SWE.1` | `ECU-PT-CMU` shall scan all cell voltages and temperatures, detect open sense wires and report balancing state to `ECU-PT-BMS` | Primary HV sensor for overcharge and thermal-runaway prevention | ASIL-D *(illustrative)* / P0 | `ECU-PT-CMU`; `ECU-PT-BMS` | `ITP-PT-001`, `UTP-PT-001` | `UC-PT-06` |
| `REQ-PT-FUN-005` | `SYS.2` | `ECU-PT-MCU` shall execute field-oriented current control with resolver feedback and gate-driver DESAT/UVLO hardware shutdown | Traction inverter must self-protect faster than software loops | ASIL-D *(illustrative)* / P0 | `ECU-PT-MCU`; `ECU-PT-EAXLE` | `STP-PT-002`, `ITP-PT-002` | `UC-PT-01`, `UC-PT-03` |
| `REQ-PT-FUN-006` | `SYS.2` | `ECU-PT-HCU` shall arbitrate engine/motor torque split and hybrid restart without depending on `HPC-CENTRAL` availability | Hybrid torque blend is safety-relevant and time-critical | ASIL-D *(illustrative)* / P0 | `ECU-PT-HCU`; `ECU-PT-ISG` | `STP-PT-001`, `ITP-PT-001` | `UC-PT-04` |
| `REQ-PT-FUN-007` | `SYS.2` | `ECU-PT-ECM`, `ECU-PT-FIC`, `ECU-PT-TCM` or merged `ECU-PT-PCM` shall provide air-path, injection and shift control with torque-intervention handshake | Certified combustion algorithms require crank-synchronous execution | ASIL-D *(illustrative)* / P1 | `ECU-PT-ECM`; `ECU-PT-FIC`; `ECU-PT-TCM`; `ECU-PT-PCM` | `STP-PT-001`, `ITP-PT-001` | `UC-PT-04`, `UC-PT-05`, `UC-PT-10` |
| `REQ-PT-FUN-008` | `SYS.2` | `ECU-PT-TMS` shall arbitrate battery, powertrain and cabin heat demand and emit pump, fan and valve setpoints via `HPC-CENTRAL` | Cross-domain thermal optimisation needs vehicle-wide state | ASIL-B *(illustrative)* / P2 | `ECU-PT-TMS`; `ECU-PT-BMS` | `STP-PT-003`, `ITP-PT-003` | `UC-PT-08` |

### 3.2 Performance / timing requirements (`REQ-PT-PERF-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-PERF-001` | `SYS.1` / `SYS.2` | End-to-end pedal-to-torque FTTI shall be bounded to 20 ms *(illustrative)* including acquisition, CAN FD transport, arbitration and inverter reaction | ISO 26262 FTTI allocation for unintended acceleration hazard | ASIL-D *(illustrative)* / P0 | `ECU-PT-VCU`; `ECU-PT-MCU` | `ATP-PT-001`, `STP-PT-001` | `UC-PT-01` |
| `REQ-PT-PERF-002` | `SYS.2` | `PT_VCU_TorqueCmd` shall cycle at 2–10 ms *(illustrative)* with a message-age timeout of 20 ms *(illustrative)* before safe torque off | Bounded staleness prevents actuation on obsolete commands | ASIL-D *(illustrative)* / P0 | `ECU-PT-VCU`; `ECU-PT-EAXLE` | `STP-PT-001`, `ITP-PT-001` | `UC-PT-01`, `UC-PT-13` |
| `REQ-PT-PERF-003` | `HWE` / `SWE.3` | Inverter phase-current deviation above 10 percent of request for more than 5 ms *(illustrative)* shall trip the gate driver in hardware | Commutation faults require microsecond-to-low-millisecond reaction *(assumption)* | ASIL-D *(illustrative)* / P0 | `ECU-PT-MCU`; `ECU-PT-ISG` | `STP-PT-002`, `ITP-PT-002` | `UC-PT-01` |
| `REQ-PT-PERF-004` | `HWE` | HVIL open shall be detected by hardware interrupt within 10 ms *(illustrative)* independent of CAN FD or Ethernet scheduling | Hard-wired interlock must not depend on bus availability | ASIL-D *(illustrative)* / P0 | `ECU-PT-BMS`; `ECU-PT-HV-JB` | `STP-PT-002`, `ITP-PT-002` | `UC-PT-02`, `UC-PT-11` |
| `REQ-PT-PERF-005` | `SYS.2` | Zonal auxiliary loops (`TC`, `EGR`, `SCR`, `AEX`, `FUEL`) shall respond within 50–300 ms *(illustrative)* with ZCU heartbeat supervision | Tolerable for emission and comfort actuators outside the torque FTTI | ASIL-B *(illustrative)* / P2 | `ECU-PT-TC`; `ECU-PT-EGR`; `ECU-PT-SCR`; `ECU-PT-AEX`; `ECU-PT-FUEL` | `STP-PT-003` | `UC-PT-10` |
| `REQ-PT-PERF-006` | `SWE.3` | Safety-related runnables on `EDGE-LOCAL` MCUs shall have WCET below 40 percent of their task period *(illustrative)* with CPU load headroom for fault reaction | Bounded execution supports ISO 26262 timing and FFI arguments | ASIL-D *(illustrative)* / P1 | `ECU-PT-VCU`; `ECU-PT-PCM`; `ECU-PT-EAXLE` | `ITP-PT-002`, `UTP-PT-002` | `UC-PT-01`, `UC-PT-08` |

### 3.3 Safety requirements (`REQ-PT-SAF-*`, ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SAF-001` | `SYS.1` | Safety Goal `SG-PT-001`: no unintended positive drive torque exceeding driver demand shall occur (HARA `HAZ-PT-001`) | ISO 26262:2018 Part 3 HARA safety goal for propulsion | ASIL-D *(illustrative)* / P0 | `ECU-PT-VCU`; `ECU-PT-MCU`; `ECU-PT-EAXLE` | `ATP-PT-001`, `STP-PT-001` | `UC-PT-01` |
| `REQ-PT-SAF-002` | `SYS.1` | Safety Goal `SG-PT-002`: HV bus shall not remain energised on isolation fault, HVIL open, contactor weld or cell overtemperature | ISO 6469 HV safety and ISO 26262 electrical hazard | ASIL-D *(illustrative)* / P0 | `ECU-PT-BMS`; `ECU-PT-HV-JB`; `ECU-PT-CMU` | `ATP-PT-002`, `STP-PT-002` | `UC-PT-02`, `UC-PT-06`, `UC-PT-07` |
| `REQ-PT-SAF-003` | `SYS.2` | TSR `TSR-PT-001`: dual pedal divergence above 5 percent of full scale for more than 20 ms *(illustrative)* shall force torque zero | Detect stuck or drifted pedal channel before actuation | ASIL-D *(illustrative)* / P0 | `ECU-PT-VCU` | `STP-PT-001`, `ITP-PT-001`, `UTP-PT-001` | `UC-PT-01` |
| `REQ-PT-SAF-004` | `SYS.2` | TSR `TSR-PT-002`: contactor weld shall be detected when commanded-open contactor voltage stays near DC-link voltage for more than 100 ms *(illustrative)*; pyrofuse path may be commanded on hard fault | Independent HV disconnect path required | ASIL-D *(illustrative)* / P0 | `ECU-PT-HV-JB`; `ECU-PT-BMS` | `STP-PT-002`, `ITP-PT-002` | `UC-PT-02`, `UC-PT-13` |
| `REQ-PT-SAF-005` | `SWE.1` | SSR `SSR-PT-001`: E2E CRC and live counter shall be verified on every safety-related torque, power-limit and stability-truncation signal before use | AUTOSAR E2E and ISO 26262 Part 6 Annex D/E practice | ASIL-D *(illustrative)* / P0 | `ECU-PT-VCU`; `ECU-PT-BMS`; `ECU-PT-MCU` | `ITP-PT-001`, `UTP-PT-001` | `UC-PT-01`, `UC-PT-13` |
| `REQ-PT-SAF-006` | `SWE.3` | Safety enables shall use dual-inverted storage with independent read-back and window watchdog supervision in ASIL-D D1 modules | Detect stuck-at and single-point faults in safety storage | ASIL-D *(illustrative)* / P0 | `ECU-PT-VCU`; `ECU-PT-MCU`; `ECU-PT-BMS` | `UTP-PT-001`, `ITP-PT-002` | `UC-PT-01`, `UC-PT-02` |
| `REQ-PT-SAF-007` | `SYS.2` | Freedom from interference (FFI) shall isolate ASIL-D torque/HV tasks from QM diagnostic, calibration and OTA tasks on merged `ECU-PT-PCM` and HPC partitions | ISO 26262 Part 4 FFI and mixed-criticality partitioning | ASIL-D / QM *(illustrative)* / P0 | `ECU-PT-PCM`; `ECU-PT-TMS` | `STP-PT-003`, `ITP-PT-003` | `UC-PT-12`, `UC-PT-13` |
| `REQ-PT-SAF-008` | `SYS.1` | On any ASIL-D D1 fault, the defined safe state shall be torque zero plus contactor open or active discharge, with propulsion-unavailable flag to D2 brake control | Prevent uncontrolled propulsion and enable friction-brake handover | ASIL-D *(illustrative)* / P0 | `ECU-PT-VCU`; `ECU-PT-BMS`; `ECU-PT-HV-JB`; `ECU-PT-MCU` | `ATP-PT-001`, `STP-PT-001`, `STP-PT-002` | `UC-PT-01`..`UC-PT-04` |

### 3.4 Security requirements (`REQ-PT-SEC-*`, ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SEC-001` | `SYS.2` | ASIL-D D1 ECUs shall perform authenticated secure boot with keys in HSM and reject unsigned calibration or OTA images | UN R156 SUMS and ISO/SAE 21434 secure boot | SEC P0 | `ECU-PT-ECM`; `ECU-PT-VCU`; `ECU-PT-BMS`; `ECU-PT-MCU` | `STP-PT-004`, `ITP-PT-003` | `UC-PT-12` |
| `REQ-PT-SEC-002` | `SYS.2` | Safety-related CAN FD frames crossing zone gateways shall carry SecOC authenticity and freshness; backbone SOME/IP traffic on `VAR-PSUV-001` shall use MACsec | AUTOSAR R24-11 Security Overview: SecOC authenticity and freshness | SEC P0 | `ECU-PT-VCU`; `ECU-PT-BMS`; `ECU-PT-TMS` | `STP-PT-004`, `ITP-PT-003` | `UC-PT-13` |
| `REQ-PT-SEC-003` | `SWE.1` | Diagnostic write and routine services (`0x2E`, `0x31`) shall require UDS `0x27` SecurityAccess; where supported `0x29` SecureAccess shall be used with security-event logging | ISO 14229-1 and ISO/SAE 21434 diagnostic access control | SEC P0 | `ECU-PT-VCU`; `ECU-PT-BMS`; `ECU-PT-ECM`; `ECU-PT-MCU` | `ITP-PT-003`, `UTP-PT-002` | `UC-PT-12`, `UC-PT-13` |
| `REQ-PT-SEC-004` | `SYS.2` | ISO 15118-20 charging sessions shall use TLS 1.3 with mutual X.509 certificate authentication and certificate revocation handling, isolated from the torque partition | ISO 15118-20 TLS and PKI requirements | SEC P0 | `ECU-PT-BMS`; `ECU-PT-HV-JB` | `STP-PT-004` | `UC-PT-07` |
| `REQ-PT-SEC-005` | `SYS.2` | Propulsion calibration shall not be flashable in `READY` or `HV_PRECHARGE`; failed signature, boot or A/B activation shall roll back to the last known-good slot with anti-rollback counter | UN R156 authenticated update and rollback to safe state | SEC P0 | `ECU-PT-ECM`; `ECU-PT-TCM`; `ECU-PT-MCU`; `ECU-PT-VCU`; `ECU-PT-BMS` | `STP-PT-004`, `ITP-PT-003` | `UC-PT-12` |
| `REQ-PT-SEC-006` | `SWE.2` | Authentication failure counters exceeding calibrated threshold *(illustrative)* shall cause fail-silent frame rejection at the gateway and latch a security DTC with audit log | Contain replay or spoofing on PT-CAN without disturbing hardware HVIL | SEC P1 | `ECU-PT-VCU`; `ECU-PT-BMS`; `ECU-PT-HV-JB` | `ITP-PT-003`, `STP-PT-004` | `UC-PT-13` |

### 3.5 Diagnostics requirements (`REQ-PT-DIA-*`, UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-DIA-001` | `SWE.1` | Every D1 ECU shall support UDS ISO 14229-1 services `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x3E` over DoIP ISO 13400 via the central gateway or CAN FD for legacy benches *(illustrative service set)* | Common workshop access and ISO 15031 OBD-II overlay for ICE derivatives | QM / P1 | `ECU-PT-VCU`; `ECU-PT-BMS`; `ECU-PT-ECM`; `ECU-PT-MCU`; `ECU-PT-SCR` | `ITP-PT-003`, `STP-PT-003` | `UC-PT-12` |
| `REQ-PT-DIA-002` | `SWE.1` | D1 shall expose DID `0xF190` VIN, `0xF195` ECU serial, `0xF18C` boot software identification, `0xF40A` HV pack SOC and `0xF40B` cell-voltage delta *(illustrative DID allocation)* | Traceable calibration, SOC and cell-imbalance read-out | QM / P1 | `ECU-PT-BMS`; `ECU-PT-CMU`; `ECU-PT-VCU` | `ITP-PT-003` | `UC-PT-06`, `UC-PT-12` |
| `REQ-PT-DIA-003` | `SWE.1` | RoutineIdentifier `0x0301` contactor test, `0x0302` AFE balancing test and `0x0303` injector trim test shall execute only in `SERVICE` with HV de-energised *(illustrative RID allocation)* | Prevent diagnostic actuation of HV or injection while drive enabled | ASIL-D interlock / P0 | `ECU-PT-BMS`; `ECU-PT-HV-JB`; `ECU-PT-CMU`; `ECU-PT-ECM`; `ECU-PT-FIC` | `ITP-PT-003`, `STP-PT-003` | `UC-PT-02`, `UC-PT-12` |
| `REQ-PT-DIA-004` | `SYS.2` | Emission-relevant DTCs `P0300`, `P0299`, `P0401`, `P20EE` and OBD readiness shall follow UN R154 / UN R83 monitoring and freeze-frame requirements for ICE and hybrid variants | Regulatory OBD conformance | QM / P0 | `ECU-PT-ECM`; `ECU-PT-FIC`; `ECU-PT-TC`; `ECU-PT-EGR`; `ECU-PT-SCR` | `ATP-PT-003`, `STP-PT-003` | `UC-PT-10`, `UC-PT-12` |
| `REQ-PT-DIA-005` | `SYS.2` | HV and propulsion DTCs `P0A80`, `P0AA6`, `P0A93`, `U0100`, `U0293` and `P1Axx` shall store freeze frame with pedal channels, DC-link voltage, cell delta and E2E counter state *(illustrative freeze-frame set)* | Workshop root-cause analysis of safety events | ASIL-D *(illustrative)* / P1 | `ECU-PT-BMS`; `ECU-PT-MCU`; `ECU-PT-VCU`; `ECU-PT-EAXLE` | `ITP-PT-003`, `STP-PT-002` | `UC-PT-01`, `UC-PT-02`, `UC-PT-06` |
| `REQ-PT-DIA-006` | `SWE.2` | Dem event debounce, DTC aging and fault reaction shall be coordinated with safety mechanism reporting so diagnostic tasks cannot mask ASIL-D safe-state transitions | FFI between QM diagnostics and ASIL-D control | ASIL-D *(illustrative)* / P1 | `ECU-PT-VCU`; `ECU-PT-PCM`; `ECU-PT-BMS`; `ECU-PT-MCU` | `ITP-PT-003`, `UTP-PT-002` | `UC-PT-12`, `UC-PT-13` |

### 3.6 Configuration / variant requirements (`REQ-PT-CFG-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-CFG-001` | `DOM` / `SYS.1` | `VAR-CEV-001` shall activate single-motor BEV torque path (`VCU`, `BMS`, `CMU`, `HV-JB`, `MCU`, `TMS`) and disable ICE, exhaust and transmission functions by variant configuration | Compact EV cost and energy envelope | ASIL-D *(illustrative)* / P0 | `ECU-PT-VCU`; `ECU-PT-MCU`; `ECU-PT-BMS` | `ATP-PT-001` | `UC-PT-01`, `UC-PT-02`, `UC-PT-03` |
| `REQ-PT-CFG-002` | `DOM` / `SYS.1` | `VAR-PSUV-001` shall activate dual-motor `EAXLE`, `AWD`, hybrid `HCU`/`ISG`, exhaust auxiliaries and MACsec-protected SOME/IP policy channel | Premium SUV integration and performance | ASIL-D *(illustrative)* / P0 | `ECU-PT-EAXLE`; `ECU-PT-AWD`; `ECU-PT-HCU`; `ECU-PT-ISG` | `ATP-PT-001`, `STP-PT-004` | `UC-PT-04`, `UC-PT-09`, `UC-PT-13` |
| `REQ-PT-CFG-003` | `DOM` / `SYS.1` | `VAR-CVAN-001` shall activate `ECM`, `FIC`, `TCM`, `SSS`, `TC`, `EGR`, `SCR`, `AEX`, `FUEL` with UN R83/R154 OBD calibration and fleet service diagnostics | Commercial van duty cycle and emissions compliance | ASIL-D / QM *(illustrative)* / P0 | `ECU-PT-ECM`; `ECU-PT-FIC`; `ECU-PT-TCM`; `ECU-PT-SSS`; `ECU-PT-SCR` | `ATP-PT-003`, `STP-PT-003` | `UC-PT-04`, `UC-PT-05`, `UC-PT-10` |
| `REQ-PT-CFG-004` | `SYS.2` | Consolidated `ECU-PT-PCM` shall be a selectable variant replacing separate `ECM` + `TCM` with FFI partitions and a single HSM/PMIC *(illustrative merge policy)* | Cost and packaging consolidation without losing ASIL-D separation | ASIL-D *(illustrative)* / P1 | `ECU-PT-PCM`; `ECU-PT-ECM`; `ECU-PT-TCM` | `STP-PT-003`, `ITP-PT-003` | `UC-PT-04`, `UC-PT-05` |
| `REQ-PT-CFG-005` | `SYS.2` | Standalone `ECU-PT-FIC` and `ECU-PT-SSS` shall be selectable only when their functions are not absorbed into `ECM` or `HCU` respectively *(illustrative merge policy)* | Avoid duplicated torque and fuel-cut authority | ASIL-D *(illustrative)* / P1 | `ECU-PT-FIC`; `ECU-PT-SSS`; `ECU-PT-HCU` | `ATP-PT-001`, `ITP-PT-001` | `UC-PT-04` |
| `REQ-PT-CFG-006` | `SWE.2` | Variant selection shall be bound at secure boot from signed configuration data; any mismatch between pedal map, inverter limits and pack limits shall inhibit `READY` | Prevent cross-variant calibration mixture | ASIL-D *(illustrative)* / P0 | `ECU-PT-VCU`; `ECU-PT-BMS`; `ECU-PT-MCU` | `STP-PT-004`, `ITP-PT-003` | `UC-PT-12` |

### 3.7 Interface requirements (`REQ-PT-IF-*`, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-IF-001` | `SWE.2` | `PT_VCU_TorqueCmd` on PT-CAN FD shall carry wheel torque in Nm, motor speed in rpm and torque limit flags, encoded as IEC 60559 little-endian with AUTOSAR E2E Profile 4 CRC and live counter *(illustrative signal layout)* | Deterministic shared interpretation and corruption detection | ASIL-D *(illustrative)* / P0 | `ECU-PT-VCU`; `ECU-PT-MCU`; `ECU-PT-EAXLE` | `ITP-PT-001`, `STP-PT-001` | `UC-PT-01` |
| `REQ-PT-IF-002` | `SWE.2` | `PT_BMS_PowerLimits` shall carry charge and discharge power in kW, pack voltage in V, SOC in percent and max cell temperature in deg C, little-endian with E2E Profile 4/11 *(illustrative layout)* | Common energy envelope for torque and regen arbitration | ASIL-D *(illustrative)* / P0 | `ECU-PT-BMS`; `ECU-PT-VCU`; `ECU-PT-HCU` | `ITP-PT-001`, `ITP-PT-002` | `UC-PT-03`, `UC-PT-06` |
| `REQ-PT-IF-003` | `SWE.2` | `CH_ESC_StabilityTorqueLimit` from D2 shall override propulsion requests and use E2E Profile 4; no Ethernet transport shall carry this signal *(illustrative protection assignment)* | Stability truncation has priority over propulsion | ASIL-D *(illustrative)* / P0 | `ECU-PT-VCU`; `ECU-PT-EAXLE` | `STP-PT-001`, `ITP-PT-001` | `UC-PT-01`, `UC-PT-09` |
| `REQ-PT-IF-004` | `SWE.2` | `CMU_CellV[1..N]` in mV and `CMU_CellTemp[1..M]` in deg C shall traverse the isolated IsoSPI/daisy-chain with CRC, packet counter and chain-break detection *(illustrative units and protection)* | Detect wiring opens and corrupted cell data | ASIL-D *(illustrative)* / P0 | `ECU-PT-CMU`; `ECU-PT-BMS` | `ITP-PT-001`, `UTP-PT-001` | `UC-PT-06` |
| `REQ-PT-IF-005` | `SWE.2` | Zonal LIN 2.2A / CAN FD actuator commands (`TC_WastegatePos`, `EGR_ValvePos`, `SCR_DefDosing`, `AEX_FlapPos`, `FUEL_PumpDuty`) shall include LIN checksum plus frame counter and ZCU heartbeat supervision *(illustrative)* | Detect stalled actuators and lost ZCU | ASIL-B *(illustrative)* / P2 | `ECU-PT-TC`; `ECU-PT-EGR`; `ECU-PT-SCR`; `ECU-PT-AEX`; `ECU-PT-FUEL` | `STP-PT-003`, `ITP-PT-003` | `UC-PT-10` |
| `REQ-PT-IF-006` | `SWE.2` | HPC-facing SOME/IP services `PT.EnergyPolicy`, `PT.DriveModeState` and `PT.TmsSetpoints` shall carry application-level freshness counters; on timeout `VCU` shall hold last valid local policy and `TMS` shall hold safe cooling demand *(illustrative)* | Central compute outage must not remove propulsion or cooling | ASIL-B *(illustrative)* / P1 | `ECU-PT-TMS`; `ECU-PT-VCU` | `STP-PT-003`, `ITP-PT-003` | `UC-PT-08`, `UC-PT-11` |

### 3.8 Environmental / EMC / thermal / power requirements (`REQ-PT-ENV-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-ENV-001` | `HWE` | Under-hood `EDGE-LOCAL` ECUs (`ECM`, `PCM`, `FIC`, `TCM`, `MCU`) shall withstand 105 deg C ambient class and liquid-cold-plate baseplate limits where fitted *(illustrative)* | Engine-bay and inverter thermal soak | ASIL-D *(illustrative)* / P1 | `ECU-PT-ECM`; `ECU-PT-FIC`; `ECU-PT-TCM`; `ECU-PT-MCU` | `STP-PT-002` | `UC-PT-08` |
| `REQ-PT-ENV-002` | `HWE` | All D1 ECUs shall satisfy UN R10 electromagnetic compatibility and ISO 16750 load-dump, reverse-polarity and transient immunity *(standard scope; test levels per OEM)* | Ignition, injector and SiC switching EMI environment | QM / P0 | `ECU-PT-ECM`; `ECU-PT-FIC`; `ECU-PT-MCU`; `ECU-PT-VCU`; `ECU-PT-BMS` | `ATP-PT-003`, `STP-PT-002` | `UC-PT-11`, `UC-PT-13` |
| `REQ-PT-ENV-003` | `HWE` | D1 electronic modules shall meet LV 124 electrical environmental test classes and conduct ESD and immunity tests *(standard scope; severity by OEM)* | Component-level electrical robustness | QM / P1 | `ECU-PT-VCU`; `ECU-PT-BMS`; `ECU-PT-HV-JB`; `ECU-PT-CMU` | `STP-PT-002` | `UC-PT-11` |
| `REQ-PT-ENV-004` | `HWE` | Aggregate D1 12 V quiescent current shall stay below 25 mA across `EDGE-LOCAL` ECUs *(illustrative)*, coordinated with `ECU-EN-EFUSE` and `ECU-EN-PWR` | Fleet parked-energy and battery stand-time budget | QM / P2 | `ECU-PT-VCU`; `ECU-PT-BMS`; `ECU-PT-MCU`; `ECU-PT-EAXLE`; `ECU-PT-ECM` | `ATP-PT-003`, `STP-PT-002` | `UC-PT-11` |
| `REQ-PT-ENV-005` | `HWE` | `VCU`, `BMS`, `HV-JB` and `MCU` control electronics shall remain operational during cold-crank supply dip on `PWR-LV-CRITICAL` with hold-up capacitance and auxiliary shedding *(assumption)* | No contactor chatter or unintended torque during crank dip | ASIL-D *(illustrative)* / P0 | `ECU-PT-VCU`; `ECU-PT-BMS`; `ECU-PT-HV-JB`; `ECU-PT-MCU` | `STP-PT-002`, `ITP-PT-002` | `UC-PT-11` |
| `REQ-PT-ENV-006` | `HWE` | Pack-mounted `CMU` and `BMS` shall maintain galvanic isolation and insulation monitoring between HV and 12 V domains *(standard scope per ISO 6469 series)* | HV shock prevention and isolation-fault detection | ASIL-D *(illustrative)* / P0 | `ECU-PT-CMU`; `ECU-PT-BMS`; `ECU-PT-HV-JB` | `STP-PT-002`, `ATP-PT-002` | `UC-PT-02`, `UC-PT-06` |

---

## 4. V-Model Level Chain and Paired Verification

### 4.1 Bidirectional level spine (DOM → SWE.4 → DOM)

| Level | Forward ID | Back-trace / parent ID | Work product | Paired verification ID | Gate |
|---|---|---|---|---|---|
| `DOM` | `DOM-PT-001` | `REQ-PT-FUN-001`, `REQ-PT-CFG-001` | Domain intent, variant envelope, regulatory scope | `ATP-PT-001` | `**Status**: Approved` |
| `SYS.1` | `SYS1-PT-001` | `DOM-PT-001` | Stakeholder requirements, Safety Goals `SG-PT-001`/`002`, HARA `HAZ-PT-001` | `ATP-PT-001`, `ATP-PT-002` | `**Status**: Approved` |
| `SYS.2` | `SYS2-PT-001` | `SYS1-PT-001` | TSR `TSR-PT-001`/`002`, FTTI split, ECU allocation and architecture `ARCH-PT-001` | `STP-PT-001`, `STP-PT-002` | `**Status**: Approved` |
| `HWE` | `HWE-PT-001` | `SYS2-PT-001` | Hardware requirements `HWE.1`–`HWE.3`: dual pedal, HVIL, DESAT, PMIC, HSM | `STP-PT-002` | `**Status**: Approved` |
| `SWE.1` | `SWE1-PT-001` | `SYS2-PT-001`, `HWE-PT-001` | Software requirements `SSR-PT-001`, E2E, plausibility, diagnostic behaviour | `ITP-PT-001` | `**Status**: Approved` |
| `SWE.2` | `SWE2-PT-001` | `SWE1-PT-001` | SWC partitioning, AUTOSAR CP/AP layers, RTE/VFB, scheduling, ports | `ITP-PT-002`, `ITP-PT-003` | `**Status**: Approved` |
| `SWE.3` | `SWE3-PT-001` | `SWE2-PT-001` | Module design `MOD-PT-001`: runnables, state machines, debounce, return codes | `UTP-PT-001` | `**Status**: Approved` |
| `SWE.4` | `SWE4-PT-001` | `SWE3-PT-001` | MISRA C:2025 code-level guards, dual-inverted enables, static allocation | `UTP-PT-002` | `**Status**: Approved` |

Reverse traceability is explicit: every child ID names its parent, and every parent ID is verified by its paired test ID. `REQ-PT-*` records in §3 cite canonical `ECU-PT-*` IDs so the chain never renumbers the [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md).

### 4.2 Functional / Algorithmic Chain

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-PT-001` | Driver-requested wheel torque is bounded by driver intent, vehicle stability and HV energy envelope | `REQ-PT-FUN-001`; `ECU-PT-VCU` | `ATP-PT-001` |
| `SYS.2` | `SYS2-PT-001` | Allocate dual-pedal plausibility, torque arbitration and stability truncation to `ECU-PT-VCU` with 2–10 ms cycle *(illustrative)* | `REQ-PT-FUN-002`; `ECU-PT-VCU` | `STP-PT-001` |
| `SWE.1` | `SWE1-PT-001` | Require dual-channel delta check, E2E verification and debounced safe-torque-off on timeout | `REQ-PT-SAF-003`, `REQ-PT-SAF-005`; `ECU-PT-VCU` | `ITP-PT-001` |
| `SWE.2` | `SWE2-PT-001` | Partition `PedalAcq_SW`, `TorqueArb_SW` and `E2E_Guard_SW` with RTE ports to BMS, ESC and MCU | `REQ-PT-IF-001`; `ECU-PT-VCU` | `ITP-PT-002` |
| `SWE.3` | `SWE3-PT-001` | `TorqueArb_Run` applies ordered gates, 20 ms debounce *(illustrative)* and limp-home cap; returns explicit status enum | `MOD-PT-001`; `ECU-PT-VCU` | `UTP-PT-001` |
| `SWE.4` | `SWE4-PT-001` | Static arrays, bounded loops, dual-inverted `enable` / `enable_inv` check before torque output | `REQ-PT-SAF-006`; `ECU-PT-VCU` | `UTP-PT-002` |
| `SYS.1` | `SYS1-PT-002` | HV energy shall be isolated on any isolation, HVIL or cell fault | `REQ-PT-SAF-002`; `ECU-PT-BMS` | `ATP-PT-002` |
| `SYS.2` | `SYS2-PT-002` | Allocate HVIL interrupt, IMD check and precharge sequence to `BMS`/`HV-JB` with hardware discharge path | `REQ-PT-FUN-003`; `ECU-PT-BMS`; `ECU-PT-HV-JB` | `STP-PT-002` |
| `SWE.1` | `SWE1-PT-002` | Require contactor feedback plausibility and weld detection within 100 ms *(illustrative)* | `REQ-PT-SAF-004`; `ECU-PT-HV-JB` | `ITP-PT-002` |
| `SWE.2` | `SWE2-PT-002` | Partition `CellMon_SW`, `ContactorCtl_SW` and `HVIL_Guard_SW` with dedicated hardware interrupt path | `REQ-PT-IF-004`; `ECU-PT-BMS`; `ECU-PT-CMU` | `ITP-PT-002` |
| `SWE.3` | `SWE3-PT-002` | `Precharge_Run` supervises DC-link rise and abort timer; `Isolation_Run` debounces IMD resistance | `MOD-PT-002`; `ECU-PT-BMS` | `UTP-PT-001` |
| `SWE.4` | `SWE4-PT-002` | Dual-inverted contactor enable with independent read-back, hardware watchdog service in safe state only | `REQ-PT-SAF-006`; `ECU-PT-HV-JB` | `UTP-PT-002` |

### 4.3 Safety Chain (ISO 26262)

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| `SYS.1` | `HAZ-PT-001` / `SG-PT-001` | No unintended drive torque; no HV shock on single fault | ASIL-D *(illustrative)* / FTTI 20 ms *(illustrative)* | `REQ-PT-SAF-001`, `REQ-PT-SAF-002`; `ECU-PT-VCU` | `ATP-PT-001`, `ATP-PT-002` |
| `SYS.2` | `SYS2-PT-003` | TSR for dual pedal plausibility, ESC truncation priority and E2E-checked torque command | ASIL-D *(illustrative)* / FTTI 20 ms *(illustrative)* | `REQ-PT-SAF-003`; `ECU-PT-VCU` | `STP-PT-001` |
| `HWE` | `HWE-PT-002` | Redundant pedal channels, independent window watchdog, PMIC voltage monitor, HVIL hard-wired loop, DESAT trip | ASIL-D *(illustrative)* / < 10 ms HVIL *(illustrative)* | `REQ-PT-SAF-004`, `REQ-PT-PERF-004`; `ECU-PT-HV-JB`; `ECU-PT-MCU` | `STP-PT-002` |
| `SWE.1` | `SWE1-PT-003` | SSR for E2E CRC/counter, timeout reaction, safe-state transition and FFI | ASIL-D *(illustrative)* / reaction < 10 ms *(illustrative)* | `REQ-PT-SAF-005`, `REQ-PT-SAF-007`; `ECU-PT-VCU` | `ITP-PT-001` |
| `SWE.2` | `SWE2-PT-003` | ASIL-D safety path separated from QM diagnostic and OTA tasks by AUTOSAR CP partitions and timing protection | ASIL-D / QM *(illustrative)* | `REQ-PT-SAF-007`; `ECU-PT-PCM` | `ITP-PT-003` |
| `SWE.3` | `SWE3-PT-003` | Debounce, plausibility, dual-inverted safety enable and Dem reporting in `TorqueArb_Run` / `Precharge_Run` | ASIL-D *(illustrative)* | `REQ-PT-SAF-006`; `ECU-PT-VCU`; `ECU-PT-BMS` | `UTP-PT-001` |
| `SWE.4` | `SWE4-PT-003` | MISRA C:2025 guards: static allocation, E2E check before actuation, inverted-enable agreement, bounded loops | ASIL-D *(illustrative)* | `REQ-PT-SAF-006`; `ECU-PT-MCU` | `UTP-PT-002` |

### 4.4 Non-Functional / Interface Chain

| Level | ID | Timing / interface / resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-PT-003` | Vehicle torque response and HV safe state bounded under worst-case temperature and supply | `REQ-PT-PERF-001`; `ECU-PT-VCU` | `ATP-PT-001` |
| `SYS.2` | `SYS2-PT-004` | PT-CAN FD 2–10 ms cycle, LIN 20–100 ms cycle, SOME/IP 10–50 ms supervisory *(illustrative)* | `REQ-PT-PERF-002`, `REQ-PT-PERF-005`; `ECU-PT-TMS` | `STP-PT-001`, `STP-PT-003` |
| `SWE.1` | `SWE1-PT-004` | Signal units, byte order, E2E profile and timeout reaction specified per interface | `REQ-PT-IF-001`..`REQ-PT-IF-006`; `ECU-PT-VCU` | `ITP-PT-001` |
| `SWE.2` | `SWE2-PT-004` | RTE/VFB ports, WCET below 40 percent task period *(illustrative)*, bus-off recovery | `REQ-PT-PERF-006`; `ECU-PT-EAXLE` | `ITP-PT-002` |
| `SWE.3` | `SWE3-PT-004` | Bounded filters, fixed-size ring buffers for E2E counters and redzones | `REQ-PT-PERF-006`; `ECU-PT-VCU` | `UTP-PT-001` |
| `SWE.4` | `SWE4-PT-004` | No dynamic allocation; explicit initialisation; compile-time constant table sizes | `REQ-PT-PERF-006`; `ECU-PT-MCU` | `UTP-PT-002` |

### 4.5 Hardware and Domain Chain

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| `DOM` | `DOM-PT-002` | Variant envelope `VAR-CEV-001` / `VAR-PSUV-001` / `VAR-CVAN-001` sets propulsion topology and regulatory scope | `REQ-PT-CFG-001`..`003`; `ECU-PT-VCU` | `ATP-PT-001`, `ATP-PT-003` |
| `SYS.1` | `SYS1-PT-004` | UN R154/83 emissions and OBD, UN R180 battery durability, UN R10 EMC, ISO 6469 HV safety | `REQ-PT-DIA-004`, `REQ-PT-ENV-002`; `ECU-PT-BMS`; `ECU-PT-SCR` | `ATP-PT-003` |
| `SYS.2` | `SYS2-PT-005` | G1–G5 placement: ASIL-D and HV loops `EDGE-LOCAL`; auxiliaries to ZCUs; thermal strategy on HPC | `REQ-PT-CFG-004`; all 20 IDs | `STP-PT-003` |
| `HWE.1` | `HWE-PT-003` | Sensors and actuators: crank/cam, pedal, resolver, cell AFE, IMD, injector/coil, contactors, gate driver | `REQ-PT-FUN-003`..`007`; `ECU-PT-CMU`; `ECU-PT-HV-JB` | `STP-PT-002` |
| `HWE.2` | `HWE-PT-004` | Hardware architecture: lockstep MCU, HSM, PMIC, HVIL discrete loop, DESAT/UVLO, cold-crank hold-up | `REQ-PT-ENV-005`, `REQ-PT-SEC-001`; `ECU-PT-MCU` | `STP-PT-002`, `STP-PT-004` |
| `HWE.3` | `HWE-PT-005` | Hardware safety mechanisms verified by fault injection: stuck pedal, cell overvoltage, HVIL open, contactor weld | `REQ-PT-SAF-004`, `REQ-PT-SAF-008`; `ECU-PT-BMS`; `ECU-PT-HV-JB` | `STP-PT-002` |

### 4.6 Paired V-Model Verification (ATP / STP / ITP / UTP)

| Development artefact | Paired test artefact | Test level | Method and fault injection | Pass criteria | Gate |
|---|---|---|---|---|---|
| `DOM-PT-001`, `SYS1-PT-001` | `ATP-PT-001` | Acceptance (vehicle / HIL) | Torque demand, pedal divergence, ESC truncation, zone failover | No torque outside driver + stability envelope; safe state reached within FTTI *(illustrative)* | `**Status**: Approved` |
| `SYS1-PT-002` | `ATP-PT-002` | Acceptance (HV bench / vehicle) | HVIL open, isolation fault, precharge timeout, cell overtemperature | Contactors open, active discharge verified, no HV accessible | `**Status**: Approved` |
| `SYS1-PT-004` | `ATP-PT-003` | Regulatory acceptance | UN R154/83 OBD drive cycles, UN R10 EMC, LV 124, quiescent-current measurement | DTC and readiness compliant; no EMC-induced torque or contactor state change | `**Status**: Approved` |
| `SYS2-PT-001`..`005`, `HWE-PT-001`..`005` | `STP-PT-001` | System test (network + HIL) | Bus load, E2E CRC/counter corruption, message ageing, cold crank | Safe torque off on any E2E or timeout fault; bus-off recovery bounded | `**Status**: Approved` |
| `SYS2-PT-002`, `HWE-PT-002`..`005` | `STP-PT-002` | System test (HV + power bench) | HVIL interrupt latency, DESAT trip, contactor weld, load dump, thermal soak | Hardware trip and discharge within bounds; no unintended energisation | `**Status**: Approved` |
| `SYS2-PT-004`, `HWE-PT-003` | `STP-PT-003` | System test (zonal + HPC) | ZCU heartbeat loss, HPC SOME/IP timeout, auxiliary stall, OBD fault maturity | Passive-safe auxiliaries, `ECM` torque derate, safe cooling held | `**Status**: Approved` |
| `REQ-PT-SEC-001`..`006` | `STP-PT-004` | Security test (TARA-driven) | Unsigned image, SecOC/MACsec replay, TLS certificate revocation, `0x27`/`0x29` brute force | Image rejected, frame dropped, security DTC latched, audit log complete | `**Status**: Approved` |
| `SWE1-PT-001`..`004` | `ITP-PT-001` | Software integration (SIL / RTE) | E2E fault injection, pedal plausibility, BMS/ESC limit arbitration | SSR behaviour matches `REQ-PT-SAF-003`/`005` and `REQ-PT-IF-001` | `**Status**: Approved` |
| `SWE2-PT-001`..`004` | `ITP-PT-002` | Integration (CP/AP + MCAL) | Watchdog service, task overrun, CPU load, contactor driver fault | FFI maintained; no QM task blocks ASIL-D runnable | `**Status**: Approved` |
| `SWE2-PT-003`, `REQ-PT-DIA-001`..`006` | `ITP-PT-003` | Diagnostic/OTA integration | UDS DID/RID read-write, routine interlock in `READY`, A/B rollback | HV de-energised interlock enforced; rollback to known-good slot | `**Status**: Approved` |
| `SWE3-PT-001`..`004`, `MOD-PT-001`/`002` | `UTP-PT-001` | Unit test (module) | Boundary values, debounce timing, return codes, CRC/counter faults | 100 percent branch coverage on ASIL-D safety paths *(illustrative target)* | `**Status**: Approved` |
| `SWE4-PT-001`..`004` | `UTP-PT-002` | Unit verification (static + dynamic) | MISRA C:2025 / CERT C checks, dual-inverted enable fault, static allocation audit | Zero forbidden constructs; inverted-enable mismatch forces safe state | `**Status**: Approved` |

---

## 5. Function and Module Design + Working Concept

### 5.1 Working concept

Driver pedal demand enters `ECU-PT-VCU` on two independent ratiometric channels with inverse-slope plausibility. `VCU` requests energy policy from `HPC-CENTRAL` (non-safety supervisor), charge/discharge limits from `ECU-PT-BMS` and stability envelope from `ECU-CH-ESC`. The ordered gate chain (pedal plausibility → ReadyToDrive and HVIL → BMS limits → ESC truncation → thermal/HPC policy → actuator coherence) determines the E2E-protected torque command sent to `ECU-PT-MCU`, `ECU-PT-EAXLE`, `ECU-PT-ECM` and `ECU-PT-ISG`. `ECU-PT-HV-JB` and `ECU-PT-BMS` own the hard-wired HVIL and contactor state; `ECU-PT-CMU` supplies independent cell overvoltage/overtemperature trip paths. Zonal auxiliaries (`TC`, `EGR`, `SCR`, `AEX`, `FUEL`) receive supervisory setpoints only and default passive-safe on ZCU loss, with `ECM` torque derate. This realises `UC-PT-01`..`UC-PT-13` and traces to `REQ-PT-FUN-001`..`008` and `REQ-PT-SAF-001`..`008`.

## Vehicle-to-Stack Context Diagram

```mermaid
flowchart LR
  DRV["Driver and dual pedal sensors"] --> VEH["Vehicle D1 propulsion domain"]
  VEH --> DOM["DOM-PT-001 domain intent and variants"]
  DOM --> SYS1["SYS1-PT-001 safety goals and HARA"]
  SYS1 --> SYS2["SYS2-PT-001 ECU allocation and TSR"]
  SYS2 --> HWE["HWE-PT-001 sensors power stage and HVIL"]
  SYS2 --> SWE1["SWE1-PT-001 software safety requirements"]
  SWE1 --> SWE2["SWE2-PT-001 SWC and RTE architecture"]
  SWE2 --> SWE3["SWE3-PT-001 runnable module design"]
  SWE3 --> SWE4["SWE4-PT-001 MISRA C code guards"]
  SWE4 --> UTP["UTP-PT-001 and UTP-PT-002 unit evidence"]
  SWE3 --> ITP["ITP-PT-001 to ITP-PT-003 integration evidence"]
  SYS2 --> STP["STP-PT-001 to STP-PT-004 system evidence"]
  SYS1 --> ATP["ATP-PT-001 to ATP-PT-003 acceptance evidence"]
```

## System Architecture Diagram

```mermaid
flowchart LR
  subgraph SENS["Sensors and HV plant"]
    PED["Dual pedal channels"]
    CMU["ECU-PT-CMU cell AFE"]
    IMD["IMD and HVIL loop"]
    RES["Resolver and phase current"]
    AUX["Boost EGR NOx flap fuel actuators"]
  end
  subgraph EDGE["EDGE-LOCAL ASIL-D control core"]
    VCU["ECU-PT-VCU torque arbiter"]
    BMS["ECU-PT-BMS master"]
    HJB["ECU-PT-HV-JB contactors"]
    MCU["ECU-PT-MCU inverter"]
    EAX["ECU-PT-EAXLE coordinator"]
    ICE["ECU-PT-ECM PCM FIC TCM SSS HCU ISG AWD"]
  end
  subgraph ZONE["Zonal and central supervisors"]
    ZCU["ZCU-FR RL RR auxiliaries"]
    HPC["HPC-CENTRAL ECU-PT-TMS"]
    ESC["ECU-CH-ESC stability truncation"]
  end
  subgraph SAFE["Safe state path"]
    STO["Safe torque off and active discharge"]
    BRK["D2 friction braking handover"]
  end
  PED --> VCU
  CMU --> BMS
  IMD --> BMS
  IMD --> HJB
  RES --> MCU
  VCU --> MCU
  VCU --> EAX
  VCU --> ICE
  BMS --> HJB
  HJB --> MCU
  ESC --> VCU
  ZCU --> AUX
  AUX --> ZCU
  ZCU --> ICE
  HPC --> VCU
  HPC --> ZCU
  VCU --> STO
  BMS --> STO
  MCU --> STO
  STO --> BRK
```

Traces to `REQ-PT-FUN-001`..`008`, `REQ-PT-SAF-002` and `SYS2-PT-005`: ASIL-D torque and HV loops stay on `EDGE-LOCAL`, while `ZCU-*` and `HPC-CENTRAL` hold only supervisory or regional I/O authority.

## Functional and Algorithmic Flow Diagram

```mermaid
flowchart TD
  START["Read dual pedal channels and drive mode"] --> PLAUS["Channels within 5 percent delta for 20 ms"]
  PLAUS -- "No" --> SAFE["Torque zero and pedal plausibility DTC"]
  PLAUS -- "Yes" --> READY["ReadyToDrive and HVIL closed"]
  READY -- "No" --> SAFE
  READY -- "Yes" --> BMSLIM["BMS discharge limit and cell temperature valid"]
  BMSLIM -- "No" --> DERATE["Apply BMS derate or propulsion inhibit"]
  BMSLIM -- "Yes" --> ESCLIM["ESC stability torque limit fresh"]
  ESCLIM -- "No" --> DERATE
  ESCLIM -- "Yes" --> THERM["Thermal and HPC energy policy valid"]
  THERM -- "No" --> DERATE
  THERM -- "Yes" --> ARB["Arbitrate torque split by active variant"]
  ARB --> E2E["E2E CRC counter and actuator feedback coherent"]
  E2E -- "No" --> LIMP["Enter limp-home torque cap and isolate faulty path"]
  E2E -- "Yes" --> CMD["Issue E2E torque commands to MCU EAXLE ECM ISG"]
  CMD --> MON["Monitor actual torque speed and phase current"]
  MON -- "Deviation beyond 10 percent for 5 ms" --> LIMP
  MON -- "Within tolerance" --> START
  DERATE --> LIMP
```

Thresholds are *(illustrative)*, traced to `REQ-PT-SAF-003`, `REQ-PT-FUN-002` and `UC-PT-01`.

## Interaction Sequence Diagram

```mermaid
sequenceDiagram
  participant DRV as "Driver and dual pedal"
  participant VCU as "ECU-PT-VCU"
  participant HPC as "HPC-CENTRAL"
  participant ESC as "ECU-CH-ESC"
  participant BMS as "ECU-PT-BMS"
  participant JB as "ECU-PT-HV-JB"
  participant MCU as "ECU-PT-MCU"
  participant EAX as "ECU-PT-EAXLE"
  DRV->>VCU: Dual pedal channels and drive mode
  VCU->>HPC: Request energy policy and drive-mode confirmation
  HPC-->>VCU: SOME/IP policy with application counter
  VCU->>BMS: Request discharge and regen power limits
  BMS-->>VCU: CAN FD limits with E2E CRC and counter
  VCU->>ESC: Request stability torque envelope
  ESC-->>VCU: CAN FD limit with E2E Profile 4
  VCU->>MCU: E2E torque command front axle
  VCU->>EAX: E2E torque command rear axle
  MCU-->>VCU: Actual torque DC-link voltage and inverter temperature
  EAX-->>VCU: Actual axle torque and split status
  Note over BMS,JB: Inject HVIL open fault
  BMS->>JB: Hardware HVIL open and contactor open request
  JB-->>BMS: Contactor feedback and DC-link decaying
  BMS->>VCU: CAN FD HV fault and discharge power zero
  VCU->>MCU: Safe torque off and active discharge command
  VCU->>EAX: Safe torque off rear axle
  MCU-->>VCU: Torque zero confirmed and discharge active
  VCU->>ESC: Propulsion unavailable flag for friction handover
```

Traces to `REQ-PT-IF-001`..`003`, `REQ-PT-SAF-008` and `UC-PT-01`, `UC-PT-02`, `UC-PT-03`.

## SWC and Software Architecture Diagram

```mermaid
flowchart TD
  subgraph CP["AUTOSAR Classic Platform on EDGE-LOCAL"]
    APP["SWCs PedalAcq TorqueArb LimbSupervisor CellMon ContactorCtl InverterCtl"]
    RTE["RTE and VFB ports"]
    BSWM["BswM WdgM Dem FiM NvM"]
    E2E["E2E Protection and SecOC"]
    COM["CAN FD COM and LIN Interface"]
    MCAL["MCAL ADC PWM GTIM Port and HSM driver"]
  end
  subgraph AP["AUTOSAR Adaptive Platform on HPC-CENTRAL"]
    TMS["Adaptive Apps ECU-PT-TMS thermal strategy"]
    SOA["SOME/IP SD and State Management"]
    DIAG["Diagnostics Server UDS and SOVD"]
    PHM["Platform Health Management"]
  end
  APP --> RTE
  RTE --> BSWM
  RTE --> E2E
  E2E --> COM
  COM --> MCAL
  BSWM --> MCAL
  TMS --> SOA
  TMS --> DIAG
  PHM --> SOA
  SOA --> COM
```

CP SWC decomposition per ID is enumerated in §6; the AP partition hosts only `ECU-PT-TMS` and non-safety policy, with local fallback per `REQ-PT-IF-006`.

## State Flow and State Machine

```mermaid
stateDiagram-v2
  state "OFF" as OFF
  state "LV_BOOT" as LV_BOOT
  state "HV_PRECHARGE" as HV_PRECHARGE
  state "READY" as READY
  state "DRIVE" as DRIVE
  state "REGEN" as REGEN
  state "CHARGE" as CHARGE
  state "LIMP_HOME" as LIMP_HOME
  state "HV_FAULT_SAFE" as HV_FAULT_SAFE
  state "SERVICE" as SERVICE
  [*] --> OFF
  OFF --> LV_BOOT: Wake CAN FD or IG_ON
  LV_BOOT --> HV_PRECHARGE: HVIL closed and isolation OK
  HV_PRECHARGE --> READY: DC-link within window
  HV_PRECHARGE --> HV_FAULT_SAFE: Precharge timeout or mismatch
  READY --> DRIVE: Gear D or R and pedal demand
  READY --> CHARGE: Plug detected and ISO 15118 authorized
  DRIVE --> REGEN: Deceleration and BMS charge limit positive
  REGEN --> DRIVE: Accelerator demand positive
  DRIVE --> LIMP_HOME: Non-critical propulsion fault
  LIMP_HOME --> READY: Fault cleared and reset
  READY --> HV_FAULT_SAFE: HVIL open or cell fault or DESAT
  DRIVE --> HV_FAULT_SAFE: Critical inverter or contactor fault
  CHARGE --> HV_FAULT_SAFE: Isolation or charge handshake fault
  HV_FAULT_SAFE --> SERVICE: Workshop diagnosis and HV lockout
  SERVICE --> LV_BOOT: Service complete and HV re-enable
  READY --> OFF: IG_OFF and quiescent timer
```

States and guards trace to `REQ-PT-FUN-003`, `REQ-PT-SAF-008` and `UC-PT-02`..`UC-PT-12`.

## Module Design and Code-Level Design

```mermaid
flowchart LR
  IN["Dual pedal raw ADC and E2E torque frames"] --> ACQ["PedalAcq_Run debounce and inverse slope check"]
  ACQ --> PLAUS["Plausibility gate"]
  PLAUS -- "Fail" --> DEM["Dem_ReportEvent P1Axx and safe torque off"]
  PLAUS -- "Pass" --> E2EV["E2E_Check CRC counter and age"]
  E2EV -- "Fail" --> DEM
  E2EV -- "Pass" --> ARB["TorqueArb_Run min of BMS ESC thermal limits"]
  ARB --> INV["Dual-inverted enable check"]
  INV -- "Mismatch" --> DEM
  INV -- "Match" --> OUT["E2E_Protect and torque command output"]
```

**SWE.3 module contract (`MOD-PT-001`, `TorqueArb_SW`):**

| Property | Design decision |
|---|---|
| Runnable | `TorqueArb_Run` at 5 ms *(illustrative)*, triggered by `GTM` / `OsTask_PT_5ms` |
| Input ports | `Pedal_Ch1_pct`, `Pedal_Ch2_pct`, `BMS_DischargeLimit_kW`, `ESC_TorqueLimit_Nm`, `TMS_PowerCap_kW`, `HVIL_Closed_B`, `E2E_Status` |
| Output ports | `TorqueCmd_Nm`, `TorqueEnable_B`, `SafeState_Reason`, `Dem_EventId` |
| Internal data | Static `uint16 pedalDelta_pct`, `uint32 timeoutCounter_ms`, `uint16 limpCap_Nm`, `uint8 e2eCounter` |
| Error handling | Return enum `PT_OK`, `PT_E_PEDAL`, `PT_E_E2E`, `PT_E_HVIL`, `PT_E_LIMIT`; any error commands torque zero |
| Safety mechanism | Dual-inverted `enable` / `enable_inv` with read-back; watchdog service only in valid state |

**SWE.4 code-level guard (MISRA C:2025 / CERT C pattern, static allocation, no dynamic memory):**

```c
/* SWE4-PT-001: defensive torque release guard, static allocation */
#include <stdint.h>
#include "TorqueArb_SW.h"

static uint16 pedalDelta_pct = 0U;
static uint16 limpCap_Nm = 0U;   /* calibrated, bounded at init */

PtStatus_T TorqueArb_Release(float32 cmd_Nm,
                            uint8 e2eOk_B,
                            uint8 hvilClosed_B,
                            uint8 *enable,
                            uint8 *enableInv)
{
    PtStatus_T st = PT_E_SAFE;
    const float32 safe_Nm = 0.0f;

    if ((e2eOk_B == 0U) || (hvilClosed_B == 0U) || (enable == NULL_PTR) || (enableInv == NULL_PTR)) {
        (void)Dem_ReportErrorStatus(DEM_PT_TORQUE_E2E, DEM_EVENT_STATUS_FAILED);
        return PT_E_E2E;          /* no output dereference on invalid-pointer path */
    }
    if ((cmd_Nm < safe_Nm) || (cmd_Nm > (float32)limpCap_Nm)) {
        (void)Dem_ReportErrorStatus(DEM_PT_TORQUE_RANGE, DEM_EVENT_STATUS_FAILED);
        *enable = 0U;
        *enableInv = 1U;
        return PT_E_LIMIT;
    }
    if (pedalDelta_pct > PT_PEDAL_DELTA_MAX_PCT) { /* calibrated, illustrative */
        *enable = 0U;
        *enableInv = 1U;
        return PT_E_PEDAL;
    }
    *enable = 1U;
    *enableInv = 0U;
    if ((*enable == *enableInv) || (*enable == 0U)) {
        *enable = 0U;
        *enableInv = 1U;
        return PT_E_SAFE;
    }
    st = PT_OK;
    return st;
}
```

Note: the invalid-pointer path returns before any output dereference, satisfying *MISRA C:2025* / *CERT C* pointer rules; `UTP-PT-002` shall assert that dual-inverted enable agreement holds on every non-error return (`REQ-PT-SAF-006`).

---

## 6. Per-Canonical-ID Derivation (all 20 `ECU-PT-*` IDs)

Host naming, SoC class, stack and ASIL align with [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §2. SWC names are domain-level allocations to be refined per ECU dossier; all ASIL values are *(illustrative)* pending OEM HARA.

| ID | Role | Host | SoC class | Stack | SWCs (>=3) | Safety | Gate | Key signals / services | Failure modes / DTC |
|---|---|---|---|---|---|---|---|---|---|
| `ECU-PT-ECM` | Engine air-path, ignition, torque indication | `EDGE-LOCAL` | AURIX TC3x/TC4x | CAN FD, AUTOSAR CP, UDS, SecOC | `AirPath_SW`, `IgnitionCtl_SW`, `TorqueInd_SW`, `ObdMon_SW` | ASIL-D *(illustrative)* | G1/G5 | `PT_ECM_IndicatedTorque`, `PT_ECM_AirMass`, OBD readiness | Misfire, stuck throttle, sensor drift; `P0300`, `U0100` |
| `ECU-PT-TCM` | Shift control, clutch and hydraulic pressure | `EDGE-LOCAL` | AURIX TC3x | CAN FD, AUTOSAR CP, UDS | `ShiftCtl_SW`, `ClutchPress_SW`, `GearSuperv_SW`, `ThermProt_SW` | ASIL-D *(illustrative)* | G1/G5 | `PT_TCM_GearActual`, `PT_TCM_ClutchPress`, shift torque request | Solenoid stuck, clutch overheat, speed-sensor loss; `U0100`, `P0700` *(illustrative)* |
| `ECU-PT-PCM` | Merged ECM+TCM variant | `EDGE-LOCAL` | AURIX TC4x | CAN FD, AUTOSAR CP, UDS | `AirPath_SW`, `ShiftCtl_SW`, `UnifiedTorque_SW`, `FfiPartition_SW` | ASIL-D *(illustrative)* | G1 | `PT_ECM_IndicatedTorque`, `PT_TCM_GearActual`, `PT_VCU_TorqueCmd` | Shared-resource interference, crank sensor loss; `P0300`, `U0100` |
| `ECU-PT-BMS` | HV battery master, SOC/SOH, contactors, charge limits | `EDGE-LOCAL` | AURIX / S32K3 | CAN FD, ISO 15118 gate, UDS, SecOC | `SocEst_SW`, `ContactorCtl_SW`, `IsolationMon_SW`, `PowerLimit_SW` | ASIL-D *(illustrative)* | G1 | `PT_BMS_PowerLimits`, `HVIL_Closed`, `PT_BMS_ContactorState` | Isolation fault, contactor weld, overcharge; `P0A80`, `P0AA6`, `U0293` |
| `ECU-PT-HCU` | Hybrid supervisory torque split and e-start | `EDGE-LOCAL` | AURIX TC3x | CAN FD, AUTOSAR CP | `TorqueSplit_SW`, `RestartState_SW`, `FuelCutSup_SW`, `EnergyArb_SW` | ASIL-D *(illustrative)* | G1/G4 | `PT_HCU_SplitReq`, `PT_ECM_IndicatedTorque`, `PT_ISG_TorqueCmd` | Restart abort, torque-split divergence; `U0100`, `P1Axx` *(illustrative)* |
| `ECU-PT-MCU` | Traction inverter and motor control | `EDGE-LOCAL` | AURIX TC4x + gate driver | CAN FD, ISO 26262 safety path, E2E | `FocCtl_SW`, `ResolverDiag_SW`, `DesatGuard_SW`, `ActiveDischarge_SW` | ASIL-D *(illustrative)* | G1 | `PT_MCU_ActualTorque`, `PT_VCU_TorqueCmd`, DC-link voltage | DESAT, phase-current deviation, coolant loss; `P0A93`, `U0293` |
| `ECU-PT-TC` | Turbocharger boost actuation | `ZCU-FR` | S32K3 | LIN 2.2A / CAN FD | `BoostCtl_SW`, `WastegateDiag_SW`, `ZcuHeartbeat_SW` | ASIL-B *(illustrative)* | G2 | `TC_WastegatePos`, boost pressure, compressor speed | Wastegate stuck, boost under/over-target; `P0299` |
| `ECU-PT-FIC` | Standalone fuel injection control | `EDGE-LOCAL` | AURIX TC3x | CAN FD, injector drivers, UDS | `InjTiming_SW`, `RailPress_SW`, `InjectorDiag_SW`, `FuelCut_SW` | ASIL-D *(illustrative)* | G1/G5 | Injector PWM, rail pressure, `PT_ECM_IndicatedTorque` | Injector short/open, rail overpressure; `P0300`, `P0190` *(illustrative)* |
| `ECU-PT-EGR` | Exhaust gas recirculation control | `ZCU-FR` | S32K3 | LIN / CAN FD | `EgrPosCtl_SW`, `DiffPressPlaus_SW`, `CoolerBypass_SW` | ASIL-B *(illustrative)* | G2 | `EGR_ValvePos`, EGR differential pressure and temp | Valve coking, flow insufficient; `P0401` |
| `ECU-PT-TMS` | Supervisory thermal management | `HPC-CENTRAL` | S32G / HPC partition | SOME/IP, CAN FD gateway, AUTOSAR AP | `CoolantState_SW`, `HeatDemandArb_SW`, `SetpointGen_SW`, `ThermalModel_SW` | ASIL-B *(illustrative)* | G3 | `PT.TmsSetpoints`, coolant pump/fan/valve demands | Service timeout, pump stall, coolant overtemperature; `U0100`, `P0A93` |
| `ECU-PT-SSS` | Start-stop control (ICE/HEV) | `EDGE-LOCAL` | AURIX TC3x | CAN FD | `StopCond_SW`, `CrankGuard_SW`, `RestartTimer_SW`, `Interlock_SW` | ASIL-D *(illustrative)* | G1 | Starter relay / ISG crank request, clutch/neutral interlock | Crank abort, low SOC, relay welded; `U0100`, `P1Axx` *(illustrative)* |
| `ECU-PT-VCU` | Vehicle torque and energy arbitration | `EDGE-LOCAL` | AURIX TC4x | CAN FD, SOME/IP, E2E | `PedalAcq_SW`, `TorqueArb_SW`, `RegenAlloc_SW`, `DriveMode_SW` | ASIL-D *(illustrative)* | G1/G4 | `PT_VCU_TorqueCmd`, `PT_VCU_TorqueArbitrationStatus`, ESC truncation | Pedal divergence, E2E failure, bus-off; `P1Axx`, `U0100`, `U0293` |
| `ECU-PT-SCR` | Exhaust aftertreatment and DEF dosing | `ZCU-RR` | S32K3 | CAN FD / LIN | `DefDose_SW`, `NoxModel_SW`, `DpfRegen_SW`, `TempGuard_SW` | ASIL-B *(illustrative)* | G2 | `SCR_DefDosing`, upstream/downstream NOx, DPF delta pressure | NOx conversion low, DEF crystallisation, dosing stuck; `P20EE` |
| `ECU-PT-AEX` | Active exhaust valve and flap control | `ZCU-RR` | S32K3 | LIN | `FlapPosCtl_SW`, `TempInhibit_SW`, `LinDiag_SW` | QM / ASIL-A *(illustrative)* | G2 | `AEX_FlapPos`, exhaust temperature and back-pressure | Flap stuck, driver overcurrent, thermal inhibit; `P04xx` *(illustrative)* |
| `ECU-PT-AWD` | AWD coupling and torque vectoring differential | `EDGE-LOCAL` | AURIX TC3x | CAN FD | `CouplingCtl_SW`, `VectorTorque_SW`, `ClutchTherm_SW`, `YawPlaus_SW` | ASIL-D *(illustrative)* | G1 | `PT_AWD_CouplingReq`, `CH_VDC_YawRate`, left/right clutch current | Clutch overheat, yaw sensor loss, E2E failure; `U0100`, `P1Axx` *(illustrative)* |
| `ECU-PT-ISG` | Integrated starter generator and SiC inverter | `EDGE-LOCAL` | AURIX TC3x + SiC inverter | CAN FD | `IsgFoc_SW`, `CrankBoost_SW`, `RegenCtl_SW`, `IsgSafety_SW` | ASIL-D *(illustrative)* | G1 | `PT_ISG_TorqueCmd`, resolver, 48 V / HV DC link | DESAT, crank torque stall, resolver loss; `P0A93`, `U0293` |
| `ECU-PT-CMU` | Battery cell monitoring slave, n-pack | `EDGE-LOCAL` pack-mounted | Battery monitor AFE | IsoSPI / daisy-chain CAN | `CellScan_SW`, `CellTherm_SW`, `Balancing_SW`, `ChainDiag_SW` | ASIL-D *(illustrative)* | G1 | `CMU_CellV[1..N]`, `CMU_CellTemp[1..M]`, AFE fault flags | Cell overvoltage, open sense wire, chain break; `P0A80`, `P0AA6` |
| `ECU-PT-HV-JB` | HV junction box / PDU controller | `EDGE-LOCAL` | S32K3 + HV contactor driver | CAN FD, HVIL | `ContactorDrv_SW`, `PrechargeSup_SW`, `HvilGuard_SW`, `PyroGuard_SW` | ASIL-D *(illustrative)* | G1 | `HVIL_Closed`, `PT_HVJB_ContactorState`, precharge enable, active discharge | HVIL open, contactor weld, precharge timeout; `P0AA6`, `U0293` |
| `ECU-PT-FUEL` | Fuel pump and supply module | `ZCU-RL` | S32K3 | LIN / PWM | `PumpPwm_SW`, `PressReg_SW`, `LevelSender_SW`, `DryRunProt_SW` | ASIL-B *(illustrative)* | G2 | `FUEL_PumpDuty`, fuel pressure and level | Pump stall, dry run, over-temperature; `P0230` *(illustrative)* |
| `ECU-PT-EAXLE` | Dual-motor / eAxle coordinator | `EDGE-LOCAL` | AURIX TC4x | CAN FD, E2E | `AxleSplit_SW`, `DiffLock_SW`, `CrossMotorPlaus_SW`, `DerateSup_SW` | ASIL-D *(illustrative)* | G1/G4 | Two `ECU-PT-MCU` command channels, `PT_EAXLE_ActualTorque`, E2E | Cross-motor torque incoherence, thermal derate, watchdog trip; `P0A93`, `U0293` |

---

## Reality Cross-Check

**Contradictions and scope limits**

- The 20 `ECU-PT-*` IDs form an architecture-level superset across ICE, HEV/PHEV, BEV and SDV; no single production vehicle implements all 20. `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` select disjoint subsets, and `ECM`+`TCM` → `PCM`, `FIC` → `ECM` and `SSS` → `HCU` are alternative consolidations, not additive functions. Any per-ECU torque authority duplicated by both standalone and merged variants is a configuration contradiction unless `REQ-PT-CFG-004`/`005` is enforced at secure boot.
- `ECU-PT-TMS` sits on `HPC-CENTRAL` while local coolant loops belong to D6 (`ECU-EN-*`); claiming central thermal control of a pump without the local loop owner would create an orphaned actuator command. The `G3` boundary in §1 restricts `TMS` to setpoint generation.
- Zonal hosting of `TC`/`EGR`/`SCR`/`AEX`/`FUEL` conflicts with any claim that a ZCU may close an ASIL-D propulsion loop; `G2` and `REQ-PT-SAF-007` forbid delegation of torque or contactor authority to `ZCU-FR/RL/RR`.
- UN R154 and UN R83 OBD/durability requirements apply to combustion and hybrid derivatives; claiming them for pure BEV `VAR-CEV-001` is out of scope, whereas UN R180 battery durability applies to electrified variants. This document separates those scopes via `REQ-PT-DIA-004` and `REQ-PT-CFG-001`..`003`.

**Illustrative assumptions requiring evidence**

- All ASIL assignments, FTTI (20 ms), pedal divergence (5 percent / 20 ms), inverter current deviation (10 percent / 5 ms), HVIL detection (10 ms), contactor-weld window (100 ms), bus cycles (2–10 ms CAN FD, 20–100 ms LIN, 10–50 ms SOME/IP), WCET headroom (40 percent), 105 deg C ambient class, 25 mA aggregate quiescent current and DID/RID numeric allocations are *(illustrative)* or *(assumption)*, not OEM-confirmed values.
- Placement of `VCU` safety arbitration on a single `EDGE-LOCAL` MCU with `HPC-CENTRAL` as supervisor assumes the 12 V critical rail and independent watchdog survive crank dip; that assumption must be verified by bench measurement (`STP-PT-002`).
- SecOC on gateway boundaries and MACsec on `VAR-PSUV-001` backbone assume key provisioning and rotation infrastructure from D8; no key hierarchy is specified here.

**Calibration and verification gaps (open ledger)**

1. FTTI budget split among `VCU` arbitration, `ESC` stability truncation and `MCU` hardware trip; validate with HARA/FTA and worst-case timing analysis.
2. Pedal plausibility thresholds, stuck-pedal detection and driver-warning/limp transition timing.
3. Precharge resistor and contactor sizing, weld threshold and cold-temperature contact-resistance envelope.
4. `BMS` SOC/SOH estimator gains, cell-delta derate curves and `CMU` balancing strategy per cell chemistry.
5. Regen/friction blend boundary with `ECU-CH-ESC` / `ECU-CH-BBW`, including low-speed, low-temperature and ABS handover.
6. Torque-split policy for `PCM`, `HCU`, `EAXLE` and `AWD` under asymmetric adhesion and component derate.
7. Cold-crank hold-up capacitance and per-ECU quiescent-current targets across the zone eFuse budget.
8. Zonal I/O timing for `TC`, `EGR`, `SCR`, `AEX`, `FUEL` including ZCU CPU/thermal interference.
9. Emissions-relevant DTC debounce, freeze-frame content and OBD readiness maturity under UN R154/83; RID interlock concept in `READY`.
10. SecOC/MACsec key rotation, ISO 15118-20 certificate revocation handling and A/B OTA activation windows consistent with UN R156 availability rules.

---
`REQ-PT-FUN-001`, `REQ-PT-SAF-001` and `REQ-PT-CFG-004` address the frozen evidence on torque-path coordination, ASIL-C/D torque monitoring versus OBD, emission-calibration protection, EV inverter control, traction power-semiconductor dead-time in software and mixed-criticality variant binding recorded in `G5-009`, `G5-010`, `G5-011`, `G2-004`, `G2-005`, `G2-010`, `G1-040`, `W7-004` and `W7-024`.

## References

1. ISO 26262:2018 Road vehicles — Functional safety, Part 6: Product development at the software level (preview), [ISO 26262-6:2018 sample PDF](https://cdn.standards.iteh.ai/samples/68388/34205953cd2c4c5f947890009caa464e/ISO-26262-6-2018.pdf) and [ISO 26262 series overview](https://www.iso.org/standard/68383.html) — accessed 2026-12-26.
2. AUTOSAR Classic Platform R24-11 Release Overview (E2E detection, CP features), [AUTOSAR_CP_TR_ReleaseOverview.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf) and [R24-11 Release Event](https://autosar.org/news-events/release-event) — accessed 2026-12-26.
3. AUTOSAR R24-11 Safety Requirements for Classic and Adaptive Platform (CP WDG, CP OS, CP E2E, PHM, EM, SM), [AUTOSAR_FO_RS_Safety.pdf](https://autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf) — accessed 2026-12-26.
4. AUTOSAR R24-11 Explanation of Security Overview (SecOC authenticity and freshness), [AUTOSAR_FO_EXP_SecurityOverview.pdf](https://autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) and [Feature Report](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_TR_Features.pdf) — accessed 2026-12-26.
5. AUTOSAR Adaptive Platform diagnostics (UDS per ISO 14229-1 and SOVD per ASAM 1.0.0), [autosar.org/standards/adaptive-platform](https://autosar.org/standards/adaptive-platform) and [AUTOSAR_AP_EXP_SOVD.pdf](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) — accessed 2026-12-26.
6. UNECE UN Regulation No. 154 (WLTP, durability of pollution control devices and OBD), [R154r3am1e.pdf](https://unece.org/sites/default/files/2024-10/R154r3am1e.pdf) and [R154 amendment 2](https://unece.org/sites/default/files/2025-05/R154r2am2e.pdf) — accessed 2026-12-26.
7. UNECE UN Regulation No. 83 (criteria emissions, OBD and durability for M1/N1 vehicles), [GRPE-87-43e_0.pdf](https://unece.org/sites/default/files/2023-01/GRPE-87-43e_0.pdf) — accessed 2026-12-26.
8. UNECE battery durability (UN R180 / UN GTR No. 22 minimum performance requirements for SOCE and SOCR), [ECE_TRANS_180a22e.pdf](https://unece.org/sites/default/files/2023-01/ECE_TRANS_180a22e.pdf) and [UNECE press release 387328](https://unece.org/media/press/387328) — accessed 2026-12-26.
9. SAE J1939-22 CAN FD Data Link Layer and SAE J1939-76/-77 functionally safe communication on CAN CC / CAN FD, [SAE J1939-22](https://sae.org/standards/j1939-22_202209-fd-data-link-layer), [SAE J1939 CAN FD Task Force](https://standardsworks.sae.org/standards-committees/j1939-fd-task-force) and [CAN in Automation summary](https://www.can-cia.org/fileadmin/cia/documents/publications/cnlm/june_2024/24-2_cnlm.pdf) — accessed 2026-12-26.
10. UNECE R155 (cybersecurity and CSMS) and R156 (software updates and SUMS), [R156e PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) — accessed 2026-12-26.
11. ISO 15118-20 TLS 1.3 mutual X.509 authentication and certificate handling, [CharIN TLS implementation guide](https://charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf) — accessed 2026-12-26.
12. ISO/SAE 21434:2021 Road vehicles — Cybersecurity engineering, [iso.org](https://www.iso.org/standard/70918.html) — accessed 2026-12-26.
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)
