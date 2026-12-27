# ECU-PT-ECM ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-ecm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-ecm.md).

# ECU-PT-ECM — Engine Control Module Per-ECU V-Model Deep Dossier

**Canonical ID:** `ECU-PT-ECM` · **Domain:** `D1` Powertrain & Propulsion  
**Level:** `DOM` / `SYS.1` / `SYS.2` / `HWE` / `SWE.1` / `SWE.2` / `SWE.3` / `SWE.4`  
**Status:** Approved — ECU baseline; OEM HARA, calibration and DTC matrices remain open (see `## Reality Cross-Check`)  
**Branch / date:** `research/domain-ecu-vmodel-deep-research`, 2026-12-26  
**Parent baselines:** [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §2, [D1 domain specification](../domains/01-powertrain-propulsion.md), [01d README](../README.md), [protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [ADR-005](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md).  
**Toolchain (plain-code references; local-only):** GitHub Spec Kit `specify` 1.5.1 plus `spec-kit-v-model` v0.7.2, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` ID schema, `**Status**: Approved` gates, `Implements`-directive guard, bidirectional trace matrix.

All numeric values not directly quoted from a cited standard are *(illustrative)* or *(assumption)* pending OEM HARA/TARA, supplier datasheets and dyno/vehicle calibration. Diagrams use only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` with quoted ASCII labels per ADR-005.

---

## 1. ECU Working Concept, Placement Gates and Host Envelope

### 1.1 Working concept

`ECU-PT-ECM` is the `EDGE-LOCAL` authority for combustion torque on ICE, HEV and PHEV derivatives. It acquires crank/cam position, manifold absolute pressure (MAP), mass air flow (MAF), intake/exhaust temperatures, wide-band and switching oxygen sensors, knock and pedal/torque arbitration messages; estimates cylinder air charge and indicated torque; computes fuel injection duration/phase and ignition advance under knock, lambda and catalyst constraints; and supervises its own actuators and emission monitors. Torque authority is delegated from `ECU-PT-VCU` (or `ECU-PT-HCU` in hybrid topologies) over E2E-protected CAN FD; `ECU-PT-ECM` reports indicated/friction torque, air mass and readiness rather than unilaterally deciding vehicle drive torque. On loss of any safety-relevant sensor, actuator or communication path, `ECU-PT-ECM` transitions to a calibrated limp-home torque cap or fuel-cut safe state inside the FTTI and latches a Dem/UDS and OBD event.

Diagnostics are split across two protocol paths that coexist in one AUTOSAR CP Classic stack: legislated OBD per ISO 15031-5 / SAE J1979 (services `$01`, `$03`, `$04`, `$07`, `$0A`) and enhanced UDS per ISO 14229-1 (services `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`). AUTOSAR CP R24-11 explicitly requires protocol prioritisation so that emission-related ISO 15031-5 requests are processed before enhanced diagnostic requests, and Dem supports `FunctionalGroupIdentifier 0x33` (OBD) ([AUTOSAR CP R24-11 DCM](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [Dem](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), accessed 2026-12-26).

### 1.2 Placement gate decision (G1-G5)

| Gate | Criterion | Decision for `ECU-PT-ECM` | Consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with FTTI below 20 ms *(illustrative)* and direct combustion actuator consequence | **PASS — retain `EDGE-LOCAL`** | Crank-synchronous injection and ignition cannot tolerate zone or HPC scheduling jitter; independent supply, window watchdog and direct injector/coil drivers remain on the ECU |
| `G2` | Regional I/O with 50-300 ms tolerance *(illustrative)*, QM/ASIL-B | **DELEGATE, do not host** | Boost actuator (`ECU-PT-TC`), EGR (`ECU-PT-EGR`), aftertreatment (`ECU-PT-SCR`), exhaust flap (`ECU-PT-AEX`) and fuel pump (`ECU-PT-FUEL`) stay on ZCUs; `ECM` issues setpoints and degrades torque on heartbeat loss |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **OUT OF SCOPE for core control** | Thermal energy policy on `HPC-CENTRAL` (`ECU-PT-TMS`) may request derate; `ECM` enforces the final local combustion cap |
| `G4` | Shared / split logic across primary and supervisor | **PARTIAL** | `ECU-PT-VCU`/`ECU-PT-HCU` arbitrates driver torque; `ECU-PT-ECM` and an on-ECU independent safety supervisor split torque estimation and fuel-cut gating; no Ethernet in the crank-synchronous loop |
| `G5` | Certified algorithm / supplier IP requiring stable MCU and toolchain | **PASS — retain `EDGE-LOCAL` CP** | Air-path, injection and OBD monitor SWCs remain on a stable AUTOSAR CP / lockstep MCU toolchain; OTA A/B updates are bounded by UN R156 availability rules |

```mermaid
flowchart TD
  START["ECU-PT-ECM placement review"] --> G1{"G1: ASIL-D crank synchronous loop?"}
  G1 -->|"Yes"| EDGE["HOST: EDGE-LOCAL lockstep MCU"]
  G1 -->|"No"| G2{"G2: Regional actuator I/O?"}
  G2 -->|"Yes"| ZCU["DELEGATE to ZCU-FR or ZCU-RR with heartbeat"]
  G2 -->|"No"| G3{"G3: Vehicle wide optimisation?"}
  G3 -->|"Yes"| HPC["POLICY on HPC-CENTRAL with local fallback"]
  G3 -->|"No"| G5{"G5: Certified engine IP and stable toolchain?"}
  G5 -->|"Yes"| EDGE
  G5 -->|"No"| REVIEW["Reallocate only after HARA and timing re-analysis"]
  EDGE --> G4{"G4: Split torque authority?"}
  G4 -->|"Yes"| SPLIT["VCU or HCU arbitrates; ECM and EcmSafeSup_SW split enforcement"]
  G4 -->|"No"| SINGLE["Single ECU enforcement with watchdog only"]
  ZCU --> DEG["ECM torque derate on ZCU heartbeat loss"]
  SPLIT --> FINAL["G1 and G5 confirmed: EDGE-LOCAL CP with UDS and OBD"]
  SINGLE --> FINAL
```

Gate logic traces to `REQ-PT-CFG-004`, `SYS2-PT-005` and `REQ-ECM-CFG-001`..`005`.

### 1.3 Host, SoC class, stack and physical envelope

| Attribute | Baseline *(illustrative unless cited)* | Rationale / trace |
|---|---|---|
| Host | `EDGE-LOCAL`, engine-bay mounted, not virtualised | Catalogue §2; `G1`/`G5`; crank/coil cable lengths |
| SoC class | AURIX TC3x/TC4x-class dual-core lockstep MCU with HSM and GTIM (catalogue SoC class; *(illustrative selection)*) | Catalogue §2; ISO 26262-6:2018 §7 spatial isolation and shared-resource management |
| Stack | AUTOSAR CP R24-11: RTE/VFB, OS, WdgM, Dem, Dcm, FiM, NvM, COM, E2E Transformer/Lib, SecOC, MCAL (ADC, GTIM, PWM, PORT, SPI, CAN FD) | [CP R24-11 Release Overview](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf), accessed 2026-12-26; catalogue §2 |
| Safety target | ASIL-D *(illustrative)*; safety goal `HAZ-ECM-001` no unintended torque / no uncontrolled fuel or spark; FTTI 20 ms *(illustrative)* | Aligned to `SG-PT-001` in [D1 domain](../domains/01-powertrain-propulsion.md) §4.3; pending OEM HARA |
| Power supply | 12 V LV rail with cold-crank hold-up to 6 V *(illustrative)*; independent eFuse feed; load-dump and reverse-battery protection per ISO 16750 / LV 124 | `REQ-ECM-ENV-001`; `UC-PT-11` |
| Power / thermal | Typical 8-15 W steady, 25 W peak at high injector/coil duty *(illustrative)*; ambient -40 to +105 deg C with 125 deg C short soak *(illustrative)*; passive conduction-cooled aluminium housing | *(assumption)* pending supplier thermal model and under-hood soak measurement |
| Memory | 2-4 MB Flash, 256-512 KB RAM, 64-128 KB EEPROM/NvM emulation *(illustrative)*; calibration dataset separated from code for signed XCP/UDS calibration | *(assumption)*; NvM fault memory and OBD IUPR counters require non-volatile retention |
| Communication | PT-CAN FD 2-10 ms torque/status cycles *(illustrative)*; LIN 20-100 ms to zonal auxiliaries *(illustrative)*; ISO 15765-4 / CAN diagnostically addressed frames for OBD and UDS | Catalogue §2; `REQ-ECM-IF-001`..`006` |
| Actuator drivers | Direct high-side/low-side injector and ignition coil channels with current feedback, peak-and-hold or voltage-controlled injection, DESAT/overcurrent shutdown *(illustrative)* | `HWE-ECM-002`; `REQ-ECM-SAF-004` |

### 1.4 Variant applicability

| Variant | Applicability | Active SWC set / posture |
|---|---|---|
| `VAR-CEV-001` (Compact EV, BEV) | **Not fitted** | Pure BEV has no combustion engine; `ECU-PT-ECM` is omitted and OBD combustion monitors do not apply. Emission monitors in `ObdEmDiag_SW` must be compile-time disabled, not merely inactive, to avoid false readiness flags |
| `VAR-PSUV-001` (Premium SUV, dual-motor with hybrid option) | **Conditional** — fitted only for HEV/PHEV powertrain option | Full 4-SWC set; `EcmSafeSup_SW` arbitrates with `ECU-PT-HCU` and `ECU-PT-ISG`; torque request originates from `ECU-PT-VCU`/`HCU`; UN R154 OBD applies to the combustion variant |
| `VAR-CVAN-001` (Commercial van, ICE or mild hybrid) | **Primary** | Full 4-SWC set; UN R83/R154 OBD, IUPR and long idle / fleet durability dominant; `ObdEmDiag_SW` carries the complete monitor and IUPR set; torque cap most often entered via zonal auxiliary heartbeat loss |

```mermaid
flowchart LR
  DRV["Driver pedal and torque demand"] --> VCU["ECU-PT-VCU or ECU-PT-HCU"]
  VCU -->|"CAN FD E2E torque request"| ECM["ECU-PT-ECM EDGE-LOCAL"]
  SEN["Crank cam MAP MAF O2 knock ECT IAT sensors"] --> ECM
  ECM --> INJ["Injector high side drivers"]
  ECM --> COIL["Ignition coil drivers"]
  ECM -->|"CAN FD indicated torque and air mass"| VCU
  ECM -->|"CAN FD setpoints and heartbeat"| ZFR["ZCU-FR ECU-PT-TC and ECU-PT-EGR"]
  ECM -->|"CAN FD setpoints and heartbeat"| ZRR["ZCU-RR ECU-PT-SCR and ECU-PT-AEX"]
  ZFR -->|"Position and fault feedback"| ECM
  ZRR -->|"Dosing and fault feedback"| ECM
  SUP["EcmSafeSup_SW independent fuel cut gate"] --> INJ
  SUP --> COIL
  DIAG["UDS and SAE J1979 tester"] -->|"ISO 15765-4"| ECM
  PWR["12 V eFuse and crank hold up"] --> ECM
  WDG["Hardware window watchdog and PMIC"] --> SUP
```

Traces to `REQ-ECM-IF-001`..`006`, `HWE-ECM-001`..`003`, `UC-ECM-01`..`07`.

---

## 2. Use-Case Catalogue (`UC-ECM-01`..`08`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state / DTC | Traced IDs / variants |
|---|---|---|---|---|---|---|
| `UC-ECM-01` Driver torque request and air-charge estimation | Driver, `ECU-PT-VCU` | Pedal travel changes in `DRIVE` | `RUN` mode, crank/cam synchronised, MAP/MAF/ECT plausible, E2E counter fresh | Indicated torque computed from air charge, lambda target and spark efficiency; reported over CAN FD | Fuel-cut or calibrated limp cap on sensor divergence; `P0101`, `P0300`, `U0100` *(illustrative DTC selection)*; `VAR-PSUV-001`, `VAR-CVAN-001` |
| `UC-ECM-02` Engine start, cold crank and restart | Driver, `ECU-PT-SSS`/`ECU-PT-HCU` | IG_ON / crank request / stop-start restart | Starter or ISG enable, rail pressure above crank minimum *(illustrative)*, immobiliser authenticated | Synchronisation within calibrated crank revolutions, injection and spark enabled, idle speed controlled | Crank abort, fuel and spark inhibit, `P0335`, `P0230` *(illustrative)*; `VAR-PSUV-001` HEV, `VAR-CVAN-001` |
| `UC-ECM-03` Injection, ignition and knock / lambda closed loop | `InjIgnCtl_SW` | Crank-synchronous angle event | Rail pressure valid, injector current feedback valid, O2 sensor heated and active | Injection duration/phase and spark advance bounded by knock, lambda and catalyst thermal limits | Retard / enrichment / cylinder deactivation to limp; `P0325`, `P0171`, `P0300` *(illustrative)* |
| `UC-ECM-04` Misfire detection and catalyst protection OBD | `ObdEmDiag_SW` | Misfire window during positive-torque operation | Engine speed within UN R154 Annex C5 §3.3.3.2 window; rough-road and shift masking applied | Misfire rate evaluated every 200 revolutions for catalyst protection and every 1,000 revolutions for emission threshold ([UN R154 Annex C5 §3.3.3.2.1](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf), accessed 2026-12-26) | Flashing MI for catalyst-damaging misfire, permanent/pending/confirmed DTC, freeze frame; `P0300` *(illustrative)* |
| `UC-ECM-05` Zonal auxiliary coordination and derate | `ECU-PT-TC`, `ECU-PT-EGR`, `ECU-PT-SCR`, `ECU-PT-AEX` | Boost, EGR or aftertreatment setpoint change | ZCU heartbeat and position feedback plausible | Boost/EGR/dosing closed loop with smoke and exhaust-temperature limits | Passive-safe auxiliary, `LIMP_HOME` torque cap, `P0299`, `P0401`, `P20EE` *(illustrative)* |
| `UC-ECM-06` Fuel-cut fail-safe and limp-home | `EcmSafeSup_SW`, `ECU-PT-VCU`/`HCU` | E2E timeout, pedal divergence, sensor loss, watchdog fault | Independent safety path armed; dual-inverted fuel-enable storage consistent | Immediate fuel/spark cut or bounded limp torque within FTTI, Dem and OBD event latched | `SAFE_FUEL_CUT`, `P1Axx` enhanced *(illustrative)*, `U0100` *(illustrative)* |
| `UC-ECM-07` Workshop diagnostics, signed calibration and OTA A/B | Authorised tester, OTA backend | UDS `0x10 0x03`, `0x22`, `0x2E`, `0x31`; or signed A/B activation | `0x27`/`0x29` authentication passed; engine speed below calibratable write interlock *(illustrative)* | DID/RID executed, calibration CRC verified, last known-good slot retained on rollback | NRC `0x22`/`0x33`; revert to previous slot, propulsion inhibited until map verification |
| `UC-ECM-08` Cyber and bus-fault containment | Gateway, SecOC monitor | SecOC freshness failure or CAN bus-off | HSM keys provisioned, freshness counters aligned | Unauthenticated torque request ignored, safe torque cap applied, security event logged | `SAFE_FUEL_CUT` on sustained loss, security DTC latched; `U0100` *(illustrative)* |

---

## 3. Mandatory Requirement Types (8 Groups, 45 Rows)

Eight-column record format per [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md); every row cites canonical `ECU-PT-ECM` and the parent D1 baseline IDs without renumbering.

### 3.1 Functional requirements (`REQ-ECM-FUN-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ECM-FUN-001` | SYS.1/SWE.1 | Estimate cylinder air charge from MAP/MAF, ECT, IAT and cam phase, then derive indicated and friction torque | Needed for VCU torque arbitration and air-path feedforward | ASIL-D *(illustrative)* / P0 | `ECU-PT-ECM`; `REQ-PT-FUN-001`; `UC-ECM-01` | Model-in-loop + dyno back-to-back torque comparison *(illustrative target: within 5 percent)* | `UTP-ECM-001`, `ATP-ECM-001` |
| `REQ-ECM-FUN-002` | SWE.1 | Compute injection duration and start-of-injection from air charge, rail pressure and lambda target | Core combustion torque and emissions actuation | ASIL-D *(illustrative)* / P0 | `ECU-PT-ECM`; `REQ-PT-FUN-003`; `UC-ECM-03` | Requirements-based unit test + injector bench flow measurement | `UTP-ECM-001`, `ITP-ECM-001` |
| `REQ-ECM-FUN-003` | SWE.1 | Compute ignition advance with knock, lambda and catalyst-thermal retard limits | Prevent knock damage and protect catalyst | ASIL-D *(illustrative)* / P0 | `ECU-PT-ECM`; `REQ-PT-FUN-002`; `UC-ECM-03` | Knock-cell dyno sweep and boundary unit tests | `UTP-ECM-001`, `ATP-ECM-001` |
| `REQ-ECM-FUN-004` | SYS.2/SWE.1 | Perform crank/cam synchronisation and lost-sync recovery without fuel or spark during unsynchronised cranking | Avoid backfire, unintended torque and catalyst damage | ASIL-D *(illustrative)* / P0 | `ECU-PT-ECM`; `REQ-PT-FUN-004`; `UC-ECM-02` | HIL crank-pattern fault injection (missing teeth, cam drift) | `STP-ECM-001`, `UTP-ECM-001` |
| `REQ-ECM-FUN-005` | SYS.2 | Broadcast indicated torque, air mass, lambda and readiness over E2E-protected CAN FD within the torque cycle | VCU/HCU require fresh combustion feedback for arbitration | ASIL-D *(illustrative)* / P0 | `ECU-PT-ECM`; `REQ-PT-IF-001`; `UC-ECM-01` | Bus analyser + E2E CRC/counter fault injection | `STP-ECM-001`, `ITP-ECM-001` |
| `REQ-ECM-FUN-006` | SYS.2 | Accept and supervise boost, EGR, DEF and exhaust-flap setpoints from zonal auxiliaries and derate torque on feedback loss | `G2` delegation requires closed-loop supervision at `ECM` | ASIL-B *(illustrative)* / P1 | `ECU-PT-ECM`; `ECU-PT-TC`; `REQ-PT-FUN-010`; `UC-ECM-05` | HIL ZCU heartbeat drop and stuck-actuator injection | `STP-ECM-003` |

### 3.2 Performance / timing requirements (`REQ-ECM-PERF-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ECM-PERF-001` | SYS.1 | Execute crank-synchronous injection/ignition tasks with angle-based scheduling and bounded WCET below 40 percent of the shortest tooth period *(illustrative)* | Tooth-loss at high rpm causes misfire and torque spike | ASIL-D *(illustrative)* / P0 | `ECU-PT-ECM`; `REQ-PT-PERF-001`; `UC-ECM-03` | Worst-case execution time trace at max rpm and max load | `STP-ECM-001`, `ITP-ECM-002` |
| `REQ-ECM-PERF-002` | SYS.2 | Maintain CAN FD torque/status transmission period of 2-10 ms *(illustrative)* and LIN auxiliary period of 20-100 ms *(illustrative)* | Align to D1 cycle budget | ASIL-D / ASIL-B *(illustrative)* / P0 | `ECU-PT-ECM`; `REQ-PT-PERF-002`; `UC-ECM-01`, `UC-ECM-05` | Bus load and jitter measurement under full fault matrix | `STP-ECM-001`, `STP-ECM-003` |
| `REQ-ECM-PERF-003` | SWE.1 | Detect loss of E2E-protected torque command within 10 ms *(illustrative)* and enter safe state within the 20 ms FTTI *(illustrative)* | Bounded reaction to corrupted command | ASIL-D *(illustrative)* / P0 | `ECU-PT-ECM`; `REQ-PT-PERF-004`; `UC-ECM-06` | Fault-injection test with counter freeze and CRC corruption | `ITP-ECM-001`, `STP-ECM-001` |
| `REQ-ECM-PERF-004` | SWE.3 | Evaluate misfire every 200 revolutions for catalyst protection and every 1,000 revolutions for emission-threshold monitoring within the UN R154 Annex C5 §3.3.3.2 window; minimum fixed limits 5 percent and 1 percent respectively | Legislated OBD monitoring rate | QM (legislated) / P0 | `ECU-PT-ECM`; [UN R154 Annex C5 §3.3.3.2.1](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) accessed 2026-12-26; `UC-ECM-04` | OBD drive-cycle test with injected cylinder misfire | `ATP-ECM-003`, `UTP-ECM-003` |
| `REQ-ECM-PERF-005` | SWE.2 | Keep total CPU load below 70 percent and RAM headroom above 20 percent at max calibration *(illustrative)* under ASIL-D and QM coexistence | Freedom from interference and timing margin | ASIL-D *(illustrative)* / P1 | `ECU-PT-ECM`; `REQ-PT-PERF-006`; `UC-ECM-03`, `UC-ECM-07` | Resource usage evaluation per ISO 26262-6:2018 Table 10 | `ITP-ECM-002` |
| `REQ-ECM-PERF-006` | SYS.1 | Respond to OBD/UDS diagnostic requests within protocol timing bounds of ISO 15031-5 and ISO 14229-2 while prioritising legislated OBD requests over enhanced UDS | Parallel OBD and UDS processing required by CP R24-11 | QM / P1 | `ECU-PT-ECM`; [AUTOSAR FO RS Diagnostics RS_Diag_04163](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Diagnostics.pdf), [ISO 15031-5](https://www.iso.org/standard/66368.html) accessed 2026-12-26; `UC-ECM-07` | Tester conformance timing test with concurrent requests | `ITP-ECM-003`, `ATP-ECM-003` |

### 3.3 Safety requirements (`REQ-ECM-SAF-*`, ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ECM-SAF-001` | SYS.1 | Safety Goal `HAZ-ECM-001`: no unintended drive torque from combustion path under single fault | Unintended acceleration / loss of propulsion hazard | ASIL-D *(illustrative)* / FTTI 20 ms *(illustrative)* / P0 | `ECU-PT-ECM`; `SG-PT-001`; `REQ-PT-SAF-001`; `UC-ECM-06` | HARA/FTA, vehicle HIL fault injection | `ATP-ECM-001`, `STP-ECM-002` |
| `REQ-ECM-SAF-002` | SYS.2 | Technical safety requirement: dual-inverted fuel-enable gate controlled by `EcmSafeSup_SW` with independent read-back before injector or coil energisation | Single-point failure of torque estimation must not enable fuel | ASIL-D *(illustrative)* / reaction below 10 ms *(illustrative)* / P0 | `ECU-PT-ECM`; `TSR-PT-001`; `REQ-PT-SAF-006`; `UC-ECM-06` | Fault injection on inverted-enable mismatch | `STP-ECM-002`, `UTP-ECM-004` |
| `REQ-ECM-SAF-003` | SWE.1 | Verify crank/cam ratio, MAP/MAF cross-plausibility and pedal/torque-request delta before fueling; debounce 20 ms *(illustrative)* before limp transition | Detect sensor drift and stuck inputs | ASIL-D *(illustrative)* / P0 | `ECU-PT-ECM`; `SSR-PT-001`; `REQ-PT-SAF-003`; `UC-ECM-01` | Software integration fault injection | `ITP-ECM-001` |
| `REQ-ECM-SAF-004` | HWE | Injector and coil drivers shall provide overcurrent/short-to-battery/short-to-ground detection with hardware shutdown and dual-channel current feedback | Actuator short can cause fire or uncontrolled torque | ASIL-D *(illustrative)* / below 5 ms trip *(illustrative)* / P0 | `ECU-PT-ECM`; `HWE-PT-003`; `REQ-PT-SAF-004`; `UC-ECM-03` | Hardware bench short/overcurrent tests | `STP-ECM-002` |
| `REQ-ECM-SAF-005` | SWE.2 | Maintain freedom from interference between ASIL-D `AirPathTorq_SW`/`InjIgnCtl_SW`/`EcmSafeSup_SW` and QM `ObdEmDiag_SW` via CP OS-Application partitioning, timing protection and bounded shared resources | ISO 26262-6:2018 §7 principles 1g-1i require restricted interrupts, spatial isolation and shared-resource management ([ISO 26262-6:2018](https://www.iso.org/standard/68388.html), accessed 2026-12-26) | ASIL-D / QM *(illustrative)* / P0 | `ECU-PT-ECM`; `SWE2-PT-003`; `REQ-PT-SAF-007`; `UC-ECM-07` | Timing/fault-injection FFI test with QM starvation | `ITP-ECM-002` |
| `REQ-ECM-SAF-006` | SWE.3/SWE.4 | Only service the hardware window watchdog when the independent safety supervisor confirms torque and fuel-enable consistency; stop servicing on any safety fault | Independent monitoring of the monitoring path | ASIL-D *(illustrative)* / P0 | `ECU-PT-ECM`; `SWE4-PT-003`; `REQ-PT-SAF-006`; `UC-ECM-06` | Inject supervisor fault and verify watchdog reset | `UTP-ECM-004`, `STP-ECM-002` |

### 3.4 Security requirements (`REQ-ECM-SEC-*`, ISO/SAE 21434 / UN R155)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ECM-SEC-001` | SYS.2 | Authenticate E2E-protected torque command with SecOC freshness counter and MAC; reject stale or unauthenticated frames | Prevent command replay or spoofing on PT-CAN FD | ASIL-D / SEC P0 | `ECU-PT-ECM`; `REQ-PT-SEC-001`; `UC-ECM-08` | SecOC replay / counter-jump injection | `STP-ECM-004` |
| `REQ-ECM-SEC-002` | SWE.1 | Gate calibration writes (`0x2E`), routine control (`0x31`) and seed/key or certificate authentication (`0x27`/`0x29`) behind signed diagnostic access and engine-speed interlock | CP R24-11 DCM improves Authentication service 0x29; prevent calibration tampering | SEC P0 | `ECU-PT-ECM`; [CP R24-11 Release Overview](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf), [ISO 14229-1](https://www.iso.org/standard/72439.html) accessed 2026-12-26; `REQ-PT-SEC-003`; `UC-ECM-07` | Negative-response and brute-force lockout test | `ITP-ECM-003`, `STP-ECM-004` |
| `REQ-ECM-SEC-003` | HWE | Store diagnostic keys, SecOC keys and calibration signatures in HSM with secure boot verification of both code and calibration partition | Stop persistent malicious calibration | SEC P0 | `ECU-PT-ECM`; `REQ-PT-SEC-004`; `UC-ECM-07` | HSM fault injection and tampered-image boot test | `STP-ECM-004` |
| `REQ-ECM-SEC-004` | SYS.2 | Log security events (authentication failure, freshness failure, invalid signature) to NvM with monotonic counter and report to gateway IDS | UN R155 / ISO/SAE 21434 monitoring and forensic evidence | SEC P1 | `ECU-PT-ECM`; `REQ-PT-SEC-006`; `UC-ECM-08` | Audit-log completeness and overwrite test | `STP-ECM-004`, `ITP-ECM-003` |
| `REQ-ECM-SEC-005` | SWE.2 | Verify signed A/B update image and anti-rollback counter before activating a calibration or SW slot; revert to last known-good on verification failure | UN R156 SUMS availability and authenticity | SEC P0 | `ECU-PT-ECM`; `REQ-PT-SEC-005`; `UC-ECM-07` | Signed, unsigned and downgraded image OTA test | `STP-ECM-004` |

### 3.5 Diagnostics requirements (`REQ-ECM-DIA-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ECM-DIA-001` | SWE.1 | Support UDS `0x19` subfunctions `0x01`/`0x02` (status mask), `0x04` (snapshot), `0x06` (extended data), `0x14` (fault detection counter) and `0x15` (permanent status) via Dem | ISO 14229-1 standard diagnostic read model | QM / P0 | `ECU-PT-ECM`; [ISO 14229-1](https://www.iso.org/standard/72439.html), [Dem SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) accessed 2026-12-26; `REQ-PT-DIA-001`; `UC-ECM-07` | UDS conformance test with injected DTC and freeze frame | `ITP-ECM-003` |
| `REQ-ECM-DIA-002` | SWE.1 | Support legislated SAE J1979 / ISO 15031-5 services `$01` (including PID `$00` supported-PID bitmap and PID `$01` DTC count/MIL), `$03` confirmed DTCs, `$04` clear, `$07` pending and `$0A` permanent DTCs | Legislated OBD scanner interoperability | QM (legislated) / P0 | `ECU-PT-ECM`; [SAE J1979_202505](https://www.sae.org/standards/j1979_202505-e-e-diagnostic-test-modes), [ISO 15031-5](https://www.iso.org/standard/66368.html) accessed 2026-12-26; `REQ-PT-DIA-004`; `UC-ECM-04`, `UC-ECM-07` | OBD scan-tool conformance test on dyno cycle | `ATP-ECM-003`, `ITP-ECM-003` |
| `REQ-ECM-DIA-003` | SWE.2 | Map internal Dem events to `FunctionalGroupIdentifier 0x33` (OBD) with separate enhanced-DTC and emission-DTC memories, freeze frame and fault detection counters | CP R24-11 Dem adds OBD functional-group support and configurable `ControlDTCSetting` | QM / P0 | `ECU-PT-ECM`; [Dem SWS R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) accessed 2026-12-26; `REQ-PT-DIA-002` | Dem configuration and DTC maturity test | `ITP-ECM-003`, `UTP-ECM-003` |
| `REQ-ECM-DIA-004` | SYS.1 | Store pending, confirmed and permanent emission-related DTCs, readiness codes and distance travelled with MIL activated; expose via standard link connector; average MI activation shall not exceed 10 driving cycles | UN R154 Annex C5 §3.6.1, §3.6.2 and §3.5.2 | QM (legislated) / P0 | `ECU-PT-ECM`; [UN R154 Annex C5](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) accessed 2026-12-26; `REQ-PT-DIA-004`; `UC-ECM-04` | Type-approval OBD demonstration and IUPR report | `ATP-ECM-003` |
| `REQ-ECM-DIA-005` | SYS.1 | Report in-use performance ratios (IUPR) for required OBD monitors in accordance with UN R83 in-use performance requirements | UN R83 adds IUPR to UN R154 Annex C5 | QM (legislated) / P1 | `ECU-PT-ECM`; [UN R83](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf) accessed 2026-12-26; `REQ-PT-DIA-004` | IUPR numerator/denominator audit after ageing cycle | `ATP-ECM-003` |
| `REQ-ECM-DIA-006` | SWE.1 | Provide UDS `0x10` session control, `0x11` ECU reset, `0x14` clear diagnostic information, `0x22`/`0x2E` DID read/write and `0x31` routine control with NRC `0x22`/`0x33` interlocks | Workshop service and calibration workflow | QM / P1 | `ECU-PT-ECM`; `REQ-PT-DIA-001`..`003`; `UC-ECM-07` | UDS tester conformance and interlock test | `ITP-ECM-003` |

### 3.6 Configuration / variant requirements (`REQ-ECM-CFG-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ECM-CFG-001` | DOM | Compile-time selection of `VAR-CEV-001` (ECM absent), `VAR-PSUV-001` (HEV/PHEV option) and `VAR-CVAN-001` (ICE/mild-hybrid primary) | Catalogue superset is not a single vehicle BOM | P0 | `ECU-PT-ECM`; `REQ-PT-CFG-001`..`003`; [variants](../../01b-vehicle-variants/README.md) | Variant matrix review and build-configuration audit | `ATP-ECM-001` |
| `REQ-ECM-CFG-002` | SYS.2 | On merged `ECU-PT-PCM` derivatives, disable standalone `ECM` torque broadcast or assign a single arbitration owner to prevent duplicate authority | Domain reality cross-check identifies ECM+TCM → PCM consolidation | ASIL-D *(illustrative)* / P0 | `ECU-PT-ECM`; `ECU-PT-PCM`; `REQ-PT-CFG-004` | Integration test on merged-ECU variant | `STP-ECM-001` |
| `REQ-ECM-CFG-003` | SWE.1 | Calibration dataset selects engine displacement, cylinder count, injector type, boost architecture and OBD monitor set from signed variant descriptor | One binary family across engine derivatives | P1 | `ECU-PT-ECM`; `REQ-PT-CFG-002`; `UC-ECM-07` | Signed descriptor validation and negative test | `ITP-ECM-003` |
| `REQ-ECM-CFG-004` | SWE.2 | Disable OBD combustion monitors and ISO 15031-5 emission PIDs at compile time when engine is absent | Prevent false readiness / MIL on BEV | P0 | `ECU-PT-ECM`; `VAR-CEV-001`; `UC-ECM-04` | Static configuration audit + scan-tool check | `ATP-ECM-003` |
| `REQ-ECM-CFG-005` | SYS.2 | Enforce placement gates `G1`/`G5` for `ECM` and `G2` for zonal auxiliaries; no ZCU may close a crank-synchronous ASIL-D loop | Domain placement contract | ASIL-D *(illustrative)* / P0 | `ECU-PT-ECM`; `SYS2-PT-005`; `REQ-PT-CFG-004` | Architecture review + bus timing proof | `STP-ECM-003` |

### 3.7 Interface requirements (`REQ-ECM-IF-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ECM-IF-001` | SWE.1 | Receive `PT_VCU_TorqueCmd` over CAN FD with E2E CRC and counter (AUTOSAR E2E profile per system design; *(assumption)*); big-endian network byte order, explicit physical scaling and timeout reaction | R24-11 E2E Library supports ASIL D but user must prove profile adequacy ([E2E Library SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26) | ASIL-D *(illustrative)* / P0 | `ECU-PT-ECM`; `REQ-PT-IF-001`; `UC-ECM-01`, `UC-ECM-06` | E2E fault matrix (CRC, counter, timeout, stale data) | `ITP-ECM-001`, `STP-ECM-001` |
| `REQ-ECM-IF-002` | SWE.1 | Broadcast `PT_ECM_IndicatedTorque` in Nm, `PT_ECM_AirMass` in mg per cylinder and `PT_ECM_Status` bitfield with E2E protection and 2-10 ms cycle *(illustrative)* | Torque feedback to VCU/HCU and TCM | ASIL-D *(illustrative)* / P0 | `ECU-PT-ECM`; `REQ-PT-IF-002`; `UC-ECM-01` | Signal scaling/freshness test | `ITP-ECM-001` |
| `REQ-ECM-IF-003` | SWE.2 | Exchange boost, EGR, DEF and flap setpoints with `ZCU-FR`/`ZCU-RR` over CAN FD/LIN with heartbeat and position feedback; define passive-safe state on timeout | Zonal I/O boundary | ASIL-B *(illustrative)* / P1 | `ECU-PT-ECM`; `REQ-PT-IF-003`; `UC-ECM-05` | Heartbeat loss and stuck-actuator HIL test | `STP-ECM-003` |
| `REQ-ECM-IF-004` | HWE | Acquire crank/cam via inductive/Hall VR conditioning, MAP/MAF via ADC with sensor-supply monitoring, O2 via analogue/LIN, knock via filtered ADC; injectors/coils via GTIM + high-side drivers | Deterministic angle acquisition and actuation | ASIL-D *(illustrative)* / P0 | `ECU-PT-ECM`; `HWE-PT-003`; `REQ-PT-IF-004`; `UC-ECM-02`, `UC-ECM-03` | Hardware-in-the-loop sensor-open/short matrix | `STP-ECM-002` |
| `REQ-ECM-IF-005` | SWE.1 | Expose legislated OBD over ISO 15765-4 CAN and enhanced UDS over ISO 15765-2 / DoIP gateway with functional and physical addressing | Scanner and workshop access | QM / P0 | `ECU-PT-ECM`; `REQ-PT-DIA-002`; `UC-ECM-07` | Protocol conformance test | `ITP-ECM-003` |
| `REQ-ECM-IF-006` | SWE.2 | Expose XCP calibration and measurement on a separate authenticated channel; never permit runtime calibration of ASIL-D safety thresholds without signature and session unlock | Protect safety calibration integrity | ASIL-D *(illustrative)* / P1 | `ECU-PT-ECM`; `REQ-PT-SEC-002`; `UC-ECM-07` | Unauthenticated calibration write rejection test | `STP-ECM-004` |

### 3.8 Environmental / EMC / thermal / power requirements (`REQ-ECM-ENV-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ECM-ENV-001` | HWE | Survive 12 V cold-crank dip to 6 V *(illustrative)* with hold-up capacitance, load dump, reverse polarity and jump-start without reset of safety state | Engine bay LV disturbances | ASIL-D *(illustrative)* / P0 | `ECU-PT-ECM`; `REQ-PT-ENV-005`; `UC-PT-11` | Cold-chamber crank-dip and load-dump bench test | `STP-ECM-002`, `ATP-ECM-002` |
| `REQ-ECM-ENV-002` | SYS.1 | Meet UN R10 electromagnetic compatibility limits with no EMC-induced change in injection, ignition or fuel-enable state | Legal EMC and safety | ASIL-D *(illustrative)* / P0 | `ECU-PT-ECM`; `REQ-PT-ENV-002`; `UC-ECM-06` | UN R10 radiated/conducted immunity test | `ATP-ECM-002` |
| `REQ-ECM-ENV-003` | HWE | Operate over -40 to +105 deg C ambient with 125 deg C short soak *(illustrative)*; apply thermal derate of injector/coil duty cycle near temperature limit | Under-hood soak and coil heating | ASIL-B *(illustrative)* / P1 | `ECU-PT-ECM`; `REQ-PT-ENV-003`; `UC-ECM-03` | Thermal soak and duty-cycle derate test | `STP-ECM-002` |
| `REQ-ECM-ENV-004` | HWE | Withstand ISO 16750 / LV 124 vibration, mechanical shock, salt spray and fluid ingress appropriate to under-hood mounting | Engine-bay durability | P1 | `ECU-PT-ECM`; `REQ-PT-ENV-004` | Environmental qualification test plan | `ATP-ECM-002` |
| `REQ-ECM-ENV-005` | SYS.2 | Keep quiescent current below 2 mA *(illustrative)* in sleep mode with wake on IG_ON, CAN FD or diagnostic request; total ECU budget participates in zone eFuse allocation | Parked-energy budget | P1 | `ECU-PT-ECM`; `REQ-PT-ENV-006`; `UC-PT-11` | Quiescent-current measurement at cold and hot soak | `STP-ECM-002` |

---

## 4. V-Model Chain and Paired Verification

### 4.1 Bidirectional level spine

| Level | Forward ID | Back-trace / parent | Work product at `ECU-PT-ECM` | Paired verification | Gate |
|---|---|---|---|---|---|
| `DOM` | `DOM-ECM-001` | `REQ-PT-CFG-001`..`005` | Variant envelope, regulatory scope, placement gates `G1`-`G5` | `ATP-ECM-001`, `ATP-ECM-003` | `**Status**: Approved` |
| `SYS.1` | `SYS1-ECM-001` | `DOM-ECM-001` | Stakeholder requirements, `HAZ-ECM-001`, `SG-ECM-001` | `ATP-ECM-001`, `ATP-ECM-002` | `**Status**: Approved` |
| `SYS.2` | `SYS2-ECM-001` | `SYS1-ECM-001` | `TSR-ECM-001`, FTTI split, `ARCH-ECM-001`, ECU/ZCU allocation | `STP-ECM-001`, `STP-ECM-003` | `**Status**: Approved` |
| `HWE` | `HWE-ECM-001` | `SYS2-ECM-001` | Sensor conditioning, injector/coil power stage, PMIC, watchdog, HSM | `STP-ECM-002` | `**Status**: Approved` |
| `SWE.1` | `SWE1-ECM-001` | `SYS2-ECM-001`, `HWE-ECM-001` | `SSR-ECM-001`, plausibility, E2E, Dem/OBD behaviour | `ITP-ECM-001`, `ITP-ECM-003` | `**Status**: Approved` |
| `SWE.2` | `SWE2-ECM-001` | `SWE1-ECM-001` | 4 SWCs, CP OS-Application partitions, RTE/VFB ports, scheduling | `ITP-ECM-002`, `ITP-ECM-003` | `**Status**: Approved` |
| `SWE.3` | `SWE3-ECM-001` | `SWE2-ECM-001` | `MOD-ECM-001`..`004`: runnables, state machines, debounce, return codes | `UTP-ECM-001`..`003` | `**Status**: Approved` |
| `SWE.4` | `SWE4-ECM-001` | `SWE3-ECM-001` | MISRA C:2025 / CERT C guards, dual-inverted fuel enable, static allocation | `UTP-ECM-004` | `**Status**: Approved` |

```mermaid
flowchart LR
  DOM["DOM-ECM-001 variant and gate policy"] --> SYS1["SYS1-ECM-001 safety goals and regulation"]
  SYS1 --> SYS2["SYS2-ECM-001 TSR FTTI and allocation"]
  SYS2 --> HWE["HWE-ECM-001 sensors drivers PMIC HSM"]
  SYS2 --> SWE1["SWE1-ECM-001 SSR E2E and diagnostics"]
  SWE1 --> SWE2["SWE2-ECM-001 SWC RTE and partitions"]
  SWE2 --> SWE3["SWE3-ECM-001 runnables and state machines"]
  SWE3 --> SWE4["SWE4-ECM-001 MISRA C safety guards"]
  DOM --> ATP["ATP-ECM-001 to ATP-ECM-003 acceptance"]
  SYS1 --> ATP
  SYS2 --> STP["STP-ECM-001 to STP-ECM-004 system and security"]
  HWE --> STP
  SWE1 --> ITP["ITP-ECM-001 to ITP-ECM-003 integration"]
  SWE2 --> ITP
  SWE3 --> UTP["UTP-ECM-001 to UTP-ECM-004 unit"]
  SWE4 --> UTP
  ATP -->|"Reverse trace and approval"| DOM
  STP -->|"Reverse trace and approval"| SYS2
  ITP -->|"Reverse trace and approval"| SWE2
  UTP -->|"Reverse trace and approval"| SWE4
```

### 4.2 Functional, safety and interface chains

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-ECM-001` | Combustion torque follows driver intent bounded by air-path, lambda and catalyst limits | `REQ-ECM-FUN-001`; `ECU-PT-ECM` | `ATP-ECM-001` |
| `SYS.2` | `SYS2-ECM-002` | Allocate air-charge estimation to `AirPathTorq_SW` and injection/ignition to `InjIgnCtl_SW` on 2-10 ms and crank-synchronous tasks *(illustrative)* | `REQ-ECM-FUN-001`..`003`; `REQ-ECM-PERF-001` | `STP-ECM-001` |
| `SWE.1` | `SWE1-ECM-002` | Require MAP/MAF cross-plausibility, crank/cam sync check and E2E freshness before fueling | `REQ-ECM-SAF-003`, `REQ-ECM-IF-001` | `ITP-ECM-001` |
| `SWE.2` | `SWE2-ECM-002` | Partition ASIL-D control SWCs from QM `ObdEmDiag_SW` with RTE ports to Dem, Dcm, E2E and MCAL | `REQ-ECM-SAF-005`, `REQ-ECM-DIA-003` | `ITP-ECM-002` |
| `SWE.3` | `SWE3-ECM-002` | `AirPath_Run` and `InjIgn_Run` apply bounded filters, debounce and explicit status enums; `ObdMon_Run` implements UN R154 misfire windows | `MOD-ECM-001`..`003`; `REQ-ECM-PERF-004` | `UTP-ECM-001`, `UTP-ECM-003` |
| `SWE.4` | `SWE4-ECM-002` | Static lookup maps, bounded loops, no dynamic allocation, dual-inverted `fuel_en`/`fuel_en_inv` guard before injector drive | `REQ-ECM-SAF-002`, `REQ-ECM-SAF-006` | `UTP-ECM-004` |
| `SYS.1` | `HAZ-ECM-001` / `SG-ECM-001` | No unintended combustion torque under single fault | ASIL-D *(illustrative)* / FTTI 20 ms *(illustrative)*; `REQ-ECM-SAF-001` | `ATP-ECM-001` |
| `SYS.2` | `TSR-ECM-001` | Independent fuel-cut gate and safe-state transition on E2E, sensor or supervisor fault | `REQ-ECM-SAF-002`, `REQ-ECM-SAF-003` | `STP-ECM-002` |
| `HWE` | `HWE-ECM-002` | Injector/coil overcurrent shutdown, window watchdog, PMIC supply monitor, HSM secure boot | `REQ-ECM-SAF-004`, `REQ-ECM-SEC-003` | `STP-ECM-002`, `STP-ECM-004` |
| `SWE.1` | `SSR-ECM-001` | E2E CRC/counter check, torque/fuel-enable consistency, Dem reporting and FFI constraints | `REQ-ECM-SAF-002`..`006` | `ITP-ECM-001` |
| `SWE.3` | `SWE3-ECM-003` | `SafeSup_Run` dual-inverted check, watchdog service gating and fault reaction manager | `MOD-ECM-004` | `UTP-ECM-004` |
| `SWE.4` | `SWE4-ECM-003` | Defensive return codes, explicit initialisation and MISRA C:2025 static-allocation compliance | `REQ-ECM-SAF-006` | `UTP-ECM-004` |

### 4.3 Paired verification matrix (ATP / STP / ITP / UTP)

| Development artefact | Paired test artefact | Level | Method and fault injection | Pass criteria | Gate |
|---|---|---|---|---|---|
| `DOM-ECM-001`, `SYS1-ECM-001` | `ATP-ECM-001` | Acceptance (vehicle / dyno / HIL) | Torque demand, pedal divergence, zonal auxiliary loss, crank abort | No torque outside driver + air-path envelope; safe state inside 20 ms FTTI *(illustrative)* | `**Status**: Approved` |
| `SYS1-ECM-001`, `HWE-ECM-001` | `ATP-ECM-002` | Environmental acceptance | UN R10 EMC, LV 124 / ISO 16750, cold-crank dip, thermal soak | No EMC-induced injection/ignition or fuel-enable state change | `**Status**: Approved` |
| `SYS1-ECM-001`, `REQ-ECM-DIA-002`..`005` | `ATP-ECM-003` | Regulatory acceptance | UN R154/83 OBD drive cycles, injected misfire, IUPR audit, MIL behaviour | Misfire monitoring at 200/1000 revolutions; pending/confirmed/permanent DTC, readiness and IUPR compliant | `**Status**: Approved` |
| `SYS2-ECM-001`..`003` | `STP-ECM-001` | System test (PT-CAN FD HIL) | Bus load, E2E CRC/counter corruption, message ageing, crank-pattern loss | Safe torque off on E2E/sync fault; bus-off recovery bounded | `**Status**: Approved` |
| `HWE-ECM-001`, `REQ-ECM-SAF-002`/`004` | `STP-ECM-002` | Hardware + power bench | Injector short/open, coil overcurrent, watchdog trip, crank dip, load dump | Hardware shutdown and fuel-cut gate within bounds; no unintended energisation | `**Status**: Approved` |
| `SYS2-ECM-003`, `REQ-ECM-IF-003` | `STP-ECM-003` | Zonal integration | `ZCU-FR`/`ZCU-RR` heartbeat loss, boost/EGR/DEF actuator stall | Passive-safe auxiliary, `ECM` limp-home torque cap, correct DTC | `**Status**: Approved` |
| `REQ-ECM-SEC-001`..`005` | `STP-ECM-004` | Security test (TARA-driven) | SecOC replay, unsigned calibration, `0x27`/`0x29` brute force, OTA downgrade | Frame/calibration rejected, security event logged, rollback to known-good | `**Status**: Approved` |
| `SWE1-ECM-001`, `SWE1-ECM-002` | `ITP-ECM-001` | Software integration (SIL / RTE) | E2E fault injection, MAP/MAF divergence, torque request out of range | SSR behaviour matches `REQ-ECM-SAF-003` and `REQ-ECM-IF-001`/`002` | `**Status**: Approved` |
| `SWE2-ECM-001`, `SWE2-ECM-002` | `ITP-ECM-002` | Integration (CP + MCAL) | Task overrun, QM starvation, WCET trace, shared-resource contention | FFI maintained per ISO 26262-6:2018 §7; CPU/RAM headroom met | `**Status**: Approved` |
| `SWE2-ECM-002`, `REQ-ECM-DIA-001`..`006` | `ITP-ECM-003` | Diagnostic / OTA integration | Concurrent OBD and UDS requests, DID/RID interlocks, A/B rollback | Legislated OBD prioritised; NRC `0x22`/`0x33` respected; rollback verified | `**Status**: Approved` |
| `SWE3-ECM-001`..`003` (`MOD-ECM-001`..`003`) | `UTP-ECM-001` (`AirPathTorq_SW`), `UTP-ECM-002` (`InjIgnCtl_SW`), `UTP-ECM-003` (`ObdEmDiag_SW`) | Unit test (module) | Boundary air-charge, tooth-loss sync, injection/ignition angle limits, misfire window and debounce, return codes | 100 percent branch coverage on ASIL-D paths *(illustrative target)* | `**Status**: Approved` |
| `SWE3-ECM-004` (`MOD-ECM-004`) | `UTP-ECM-004` (`EcmSafeSup_SW` static + dynamic) | Unit verification (supervisor + code guards) | MISRA C:2025 / CERT C, inverted-enable mismatch, watchdog no-service, static-allocation audit | Zero forbidden constructs; mismatch forces `SAFE_FUEL_CUT` | `**Status**: Approved` |
| `SWE4-ECM-001`..`003` | `UTP-ECM-004` | Unit verification (static + dynamic) | MISRA C:2025 / CERT C, inverted-enable mismatch, static-allocation audit | Zero forbidden constructs; mismatch forces `SAFE_FUEL_CUT` | `**Status**: Approved` |

### 4.4 Global ECM mode state machine and powertrain sequence

```mermaid
stateDiagram-v2
  state "OFF" as OFF
  state "LV_BOOT" as LV_BOOT
  state "CRANK_SYNC" as CRANK_SYNC
  state "RUN" as RUN
  state "LIMP_HOME" as LIMP_HOME
  state "SAFE_FUEL_CUT" as SAFE_FUEL_CUT
  state "DIAG_SERVICE" as DIAG_SERVICE
  state "SLEEP" as SLEEP
  [*] --> OFF
  OFF --> LV_BOOT: IG_ON or CAN wake
  LV_BOOT --> CRANK_SYNC: Starter or ISG crank and immobiliser OK
  LV_BOOT --> SLEEP: No wake and quiescent timer expired
  CRANK_SYNC --> RUN: Crank and cam synced and rail pressure OK
  CRANK_SYNC --> SAFE_FUEL_CUT: Sync lost or crank timeout
  RUN --> LIMP_HOME: Auxiliary heartbeat loss or non-critical sensor drift
  RUN --> SAFE_FUEL_CUT: E2E loss or inverted enable mismatch or watchdog fault
  LIMP_HOME --> RUN: Fault cleared and reset conditions met
  LIMP_HOME --> SAFE_FUEL_CUT: Safety supervisor fault
  RUN --> DIAG_SERVICE: UDS extended session and speed below interlock
  DIAG_SERVICE --> RUN: Session ends and calibration CRC valid
  DIAG_SERVICE --> SAFE_FUEL_CUT: Invalid signature or write failure
  SAFE_FUEL_CUT --> LV_BOOT: IG_OFF and fault memory stored
  RUN --> SLEEP: IG_OFF and engine stop confirmed
  SLEEP --> LV_BOOT: CAN or IG_ON wake
```

Mode transitions trace to `REQ-ECM-SAF-001`..`006`, `REQ-ECM-DIA-006` and `UC-ECM-02`, `UC-ECM-06`, `UC-ECM-07`.

```mermaid
sequenceDiagram
  participant DRV as "Driver pedal"
  participant VCU as "ECU-PT-VCU"
  participant ECM as "ECU-PT-ECM"
  participant SUP as "EcmSafeSup_SW"
  participant DRVHW as "Injector and coil drivers"
  participant DEM as "Dem and Dcm"
  participant ZCU as "ZCU-FR auxiliary"
  DRV->>VCU: Pedal channels and drive demand
  VCU->>ECM: CAN FD torque request with E2E CRC and counter
  ECM->>ECM: Verify E2E and air charge plausibility
  ECM->>SUP: Request fuel enable with torque estimate
  SUP-->>ECM: Dual inverted enable confirmation
  ECM->>DRVHW: Crank synchronous injection and ignition
  DRVHW-->>ECM: Injector current and coil feedback
  ECM->>VCU: Indicated torque and air mass with E2E
  ECM->>ZCU: Boost and EGR setpoint with heartbeat
  ZCU-->>ECM: Actuator position feedback
  Note over VCU,ECM: Inject E2E counter freeze and zonal heartbeat loss
  ECM->>SUP: Revoke fuel enable on fault
  SUP->>DRVHW: Hardware fuel and spark cut within FTTI
  ECM->>DEM: Report Dem event and OBD freeze frame
  ECM->>VCU: Torque zero and limp or safe state status
  DEM-->>VCU: Diagnostic status over CAN FD
```

Traces to `REQ-ECM-IF-001`..`003`, `REQ-ECM-SAF-002`, `REQ-ECM-SAF-006` and `UC-ECM-01`, `UC-ECM-05`, `UC-ECM-06`.

---

## 5. Per-SWC Design (4 SWCs)

Software architecture follows ISO 26262-6:2018 §7 principles 1a-1i (hierarchical structure, restricted size/complexity, cohesion, loose coupling, scheduling, restricted interrupts, spatial isolation, shared-resource management), accessed 2026-12-26 at [ISO 26262-6:2018](https://www.iso.org/standard/68388.html). AUTOSAR CP R24-11 RTE/VFB connects the four SWCs to Dem, Dcm, FiM, WdgM, NvM, COM/E2E/SecOC and MCAL. ASIL-D SWCs run in an ASIL-D OS-Application; `ObdEmDiag_SW` runs in a QM OS-Application with timing protection and bounded shared buffers to preserve FFI.

### 5.1 SWC-1 `AirPathTorq_SW` — Air-Path and Indicated Torque Estimation

**Role / ASIL:** ASIL-D *(illustrative)*. Estimates air charge per cylinder, lambda target, pumping/friction losses and indicated torque; supplies torque baseline to `InjIgnCtl_SW` and `EcmSafeSup_SW`. Domain trace: `AirPath_SW`, `TorqueInd_SW` in [D1 domain](../domains/01-powertrain-propulsion.md) §6.

#### Block architecture

```mermaid
flowchart TD
  subgraph INPUTS["Sensors and bus inputs"]
    MAP["MAP and MAF ADC"]
    TEMP["ECT IAT and intake temp"]
    CAM["Crank and cam angle"]
    O2["Wideband and switching O2"]
    BUS["VCU torque request with E2E"]
  end
  subgraph SWC["AirPathTorq_SW ASIL-D OS-Application"]
    ACQ["SensorAcq_Run scaling and filtering"]
    PLAUS["Plausibility_Run cross checks and debounce"]
    CHARGE["AirCharge_Run volumetric efficiency model"]
    TORQ["TorqEst_Run indicated and friction torque"]
    LIMIT["Limit_Run catalyst and smoke caps"]
    OUT["PortWriter_Run RTE outputs"]
  end
  MAP --> ACQ
  TEMP --> ACQ
  CAM --> ACQ
  O2 --> ACQ
  BUS --> PLAUS
  ACQ --> PLAUS
  PLAUS --> CHARGE
  CHARGE --> TORQ
  TORQ --> LIMIT
  LIMIT --> OUT
  PLAUS -->|"Sensor fault"| FAULT["Dem event and degraded estimate"]
  OUT -->|"Air mass and torque"| INJ["InjIgnCtl_SW"]
  OUT -->|"Torque estimate"| SUP["EcmSafeSup_SW"]
  OUT -->|"CAN FD E2E"| VCU["ECU-PT-VCU"]
```

#### Decision flowchart

```mermaid
flowchart TD
  A["Start AirPath_Run"] --> B{"Crank and cam synchronised?"}
  B -->|"No"| C["Inhibit fueling request and set SYNC_LOST"]
  B -->|"Yes"| D{"MAP MAF ECT IAT in range?"}
  D -->|"No"| E{"Debounce 20 ms elapsed?"}
  E -->|"No"| F["Hold last valid estimate and increment FDC"]
  E -->|"Yes"| G["Report Dem sensor event and select substitute model"]
  D -->|"Yes"| H{"MAF and MAP cross plausible?"}
  H -->|"No"| G
  H -->|"Yes"| I["Compute air charge and indicated torque from calibrated maps"]
  I --> J{"Torque demand above catalyst or smoke cap?"}
  J -->|"Yes"| K["Clamp to cap and flag derate"]
  J -->|"No"| L["Publish E2E protected air mass and torque"]
  G --> M["Request limp home cap from EcmSafeSup_SW"]
  K --> L
  C --> N["Return status enum"]
  F --> N
  M --> N
  L --> N
```

#### Sequence diagram

```mermaid
sequenceDiagram
  participant MCAL as "MCAL ADC and GTIM"
  participant AP as "AirPathTorq_SW"
  participant RTE as "RTE and E2E Transformer"
  participant VCU as "ECU-PT-VCU"
  participant INJ as "InjIgnCtl_SW"
  participant DEM as "Dem"
  MCAL->>AP: MAP MAF ECT IAT crank and cam angle
  AP->>AP: Scale filter and check range
  RTE->>AP: VCU torque request with E2E CRC and counter
  AP->>AP: Verify E2E and cross plausibility
  AP->>INJ: Air charge mg per cylinder and indicated torque
  INJ-->>AP: Requested lambda and spark efficiency feedback
  AP->>RTE: Air mass and indicated torque signal group
  RTE->>VCU: CAN FD E2E protected broadcast
  Note over MCAL,DEM: Inject MAF open circuit fault
  MCAL->>AP: MAF signal below diagnostic floor
  AP->>DEM: Set sensor fault detection counter
  AP->>INJ: Substitute MAP based air charge and derate flag
```

#### State machine

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "SYNC_LOST" as SYNC_LOST
  state "NORMAL_EST" as NORMAL_EST
  state "SUBSTITUTE_EST" as SUBSTITUTE_EST
  state "DERATE" as DERATE
  state "FAULT_LATCHED" as FAULT_LATCHED
  [*] --> INIT
  INIT --> SYNC_LOST: Power on reset and no crank sync
  SYNC_LOST --> NORMAL_EST: Crank cam ratio valid and sensors plausible
  NORMAL_EST --> SUBSTITUTE_EST: Single sensor fault and 20 ms debounce
  NORMAL_EST --> DERATE: Catalyst or smoke cap active
  SUBSTITUTE_EST --> DERATE: Substitute model confidence low
  SUBSTITUTE_EST --> NORMAL_EST: Sensor recovered for 100 ms
  DERATE --> NORMAL_EST: Cap cleared
  NORMAL_EST --> FAULT_LATCHED: Dual sensor disagreement or E2E loss
  SUBSTITUTE_EST --> FAULT_LATCHED: Substitute limit exceeded
  FAULT_LATCHED --> INIT: Fault cleared and ignition cycle reset
```

#### Inputs / outputs

| Direction | Name | Source / sink | Unit / encoding | Protection |
|---|---|---|---|---|
| IN | MAP, MAF, ECT, IAT, O2 | MCAL ADC / LIN | kPa, kg/h, deg C, lambda ratio | Range + ration check |
| IN | Crank/cam tooth events | GTIM | degrees crank angle | Sync ratio + tooth-gap monitor |
| IN | `PT_VCU_TorqueCmd` | CAN FD RTE | Nm, 1 Nm/bit *(assumption)* | E2E CRC + counter + SecOC |
| OUT | `PT_ECM_AirMass`, `PT_ECM_IndicatedTorque` | RTE to VCU/HCU/TCM | mg/cyl, Nm | E2E CRC + counter |
| OUT | Air charge, lambda target, derate flag | `InjIgnCtl_SW`, `EcmSafeSup_SW` | Internal RTE ports | Redundant range check at receiver |

#### Scheduling

| Runnable / task | Trigger | Period *(illustrative)* | Priority | ASIL | Max WCET *(illustrative)* |
|---|---|---|---|---|---|
| `SensorAcq_Run` | 10 ms OS task + ADC ISR | 2-10 ms | High | ASIL-D | 0.3 ms |
| `Plausibility_Run` | 10 ms OS task | 10 ms | High | ASIL-D | 0.2 ms |
| `AirCharge_Run` / `TorqEst_Run` | 10 ms OS task | 10 ms | High | ASIL-D | 0.6 ms |
| `AngleSync_Run` | GTIM tooth ISR | Crank-angle synchronous | Highest bounded | ASIL-D | 0.05 ms |

#### Calibration parameters *(all illustrative)*

| Parameter | Meaning | Typical range *(illustrative)* | Safety bounds |
|---|---|---|---|
| `VE_Table[Nrpm][Nload]` | Volumetric efficiency map | 0.3-1.1 dimensionless *(illustrative)* | Clamped to physical envelope |
| `MAF_MAP_DeltaMax` | Cross-plausibility tolerance | 10-20 percent *(illustrative)* | Exceedance starts FDC |
| `SensorDebounce_ms` | Fault debounce | 20 ms *(illustrative)* | Bounded by FTTI budget |
| `CatalystTempCap_degC` | Catalyst thermal torque cap | 850-950 deg C *(illustrative)* | Override by `EcmSafeSup_SW` |

#### Failure modes and DTC / UDS / J1979

| Failure mode | Detection | Safe reaction | Emission DTC (SAE J1979 / J2012-DA) | UDS / Dem handling |
|---|---|---|---|---|
| MAF drift or open circuit | Range + MAP cross-plausibility | MAP-based substitute + torque derate | `P0101`/`P0102` *(illustrative)* | `0x19 0x02`/`0x04`, FDC via `0x19 0x14`, freeze frame |
| MAP sensor short / stuck | Rail/barometric comparison | Substitute + limp | `P0107`/`P0108` *(illustrative)* | Dem event with OBD group `0x33` |
| Crank/cam sync loss | Tooth-gap monitor | Fuel/spark inhibit via supervisor | `P0335` *(illustrative)* | `0x19 0x02`, high-priority Dem event |
| Torque estimation divergence | Independent `EcmSafeSup_SW` comparison | `SAFE_FUEL_CUT` | `P1Axx` enhanced *(illustrative)* | `0x19 0x06` extended data, security/audit log if tamper suspected |

### 5.2 SWC-2 `InjIgnCtl_SW` — Injection and Ignition Control

**Role / ASIL:** ASIL-D *(illustrative)*. Converts air-charge and torque target into crank-synchronous injection pulse width/phase and spark advance with knock, lambda, rail-pressure and catalyst-protection limits. Domain trace: `IgnitionCtl_SW`, `InjTiming_SW` in [D1 domain](../domains/01-powertrain-propulsion.md) §6.

#### Block architecture

```mermaid
flowchart TD
  subgraph INPUTS2["Inputs"]
    AIR["Air charge and lambda target from AirPathTorq_SW"]
    ANG["Crank angle and rpm"]
    RAIL["Rail pressure and injector current"]
    KNOCK["Knock sensor and O2 feedback"]
    SUP["Fuel enable gate from EcmSafeSup_SW"]
  end
  subgraph SWC2["InjIgnCtl_SW ASIL-D OS-Application"]
    FUELCALC["FuelMass_Run injection duration and phase"]
    SPARKCALC["SparkCalc_Run base and knock retard"]
    RAILCOMP["RailComp_Run pressure compensation"]
    KNOCKCTL["KnockCtl_Run closed loop retard"]
    GATE["ActuatorGate_Run dual inverted enable"]
    DRV["GTIM and injector coil command"]
  end
  AIR --> FUELCALC
  ANG --> FUELCALC
  ANG --> SPARKCALC
  RAIL --> RAILCOMP
  KNOCK --> KNOCKCTL
  RAILCOMP --> FUELCALC
  KNOCKCTL --> SPARKCALC
  FUELCALC --> GATE
  SPARKCALC --> GATE
  SUP --> GATE
  GATE --> DRV
  GATE -->|"Gate mismatch"| CUT["Hardware fuel and spark cut"]
```

#### Sequence diagram

```mermaid
sequenceDiagram
  participant GTIM as "GTIM angle interrupt"
  participant II as "InjIgnCtl_SW"
  participant SUP as "EcmSafeSup_SW"
  participant DRV as "Injector and coil drivers"
  participant DEM as "Dem"
  GTIM->>II: Crank angle tooth event and rpm
  II->>II: Compute injection duration and spark advance
  II->>SUP: Request fuel enable for angle window
  SUP-->>II: Dual inverted enable valid
  II->>DRV: Injection pulse and coil charge at angle
  DRV-->>II: Injector current profile and coil current
  II->>II: Detect short open and misfire burn duration
  Note over II,DRV: Inject injector short to ground
  DRV->>II: Overcurrent and low current feedback
  II->>SUP: Revoke fuel and spark enable for affected bank
  II->>DEM: Report actuator fault and freeze frame
  II->>DRV: Disable affected channel and request limp torque
```

#### State machine / timing view

```mermaid
stateDiagram-v2
  state "DISABLED" as DISABLED
  state "SYNC_WAIT" as SYNC_WAIT
  state "ANGLE_ARMED" as ANGLE_ARMED
  state "FIRING" as FIRING
  state "KNOCK_RETARD" as KNOCK_RETARD
  state "BANK_CUT" as BANK_CUT
  state "HARD_CUT" as HARD_CUT
  [*] --> DISABLED
  DISABLED --> SYNC_WAIT: Fuel enable requested and sync pending
  SYNC_WAIT --> ANGLE_ARMED: Crank cam sync valid
  ANGLE_ARMED --> FIRING: Injection and spark angle reached
  FIRING --> ANGLE_ARMED: Tooth window complete
  FIRING --> KNOCK_RETARD: Knock detected
  KNOCK_RETARD --> ANGLE_ARMED: Retard decay complete
  FIRING --> BANK_CUT: Injector or coil channel fault
  BANK_CUT --> ANGLE_ARMED: Channel recovered and fault cleared
  ANGLE_ARMED --> HARD_CUT: Dual inverted enable mismatch or overcurrent
  BANK_CUT --> HARD_CUT: Safety supervisor revokes enable
  HARD_CUT --> DISABLED: IG_OFF and safe state latched
```

#### Inputs / outputs

| Direction | Name | Source / sink | Unit / encoding | Protection |
|---|---|---|---|---|
| IN | Air charge, lambda target, torque target | `AirPathTorq_SW` | mg/cyl, dimensionless, Nm | Range + freshness counter |
| IN | Rail pressure, injector current, coil current | MCAL ADC / driver IC | bar, A | Short/open current window |
| IN | Knock, O2, ECT, catalyst model | MCAL / `ObdEmDiag_SW` | filtered counts, lambda, deg C | Plausibility + sensor-heater status |
| IN | `fuel_en` / `fuel_en_inv` | `EcmSafeSup_SW` | dual inverted booleans | Independent read-back agreement |
| OUT | Injection pulse, coil dwell, bank cut | GTIM / power drivers | crank degrees, ms, enable bitmask | Hardware overcurrent shutdown |

#### Scheduling *(illustrative)*

| Runnable / task | Trigger | Period | Priority | ASIL | Max WCET |
|---|---|---|---|---|---|
| `FuelMass_Run` | 2 ms / angle-synchronous | 2 ms or per cylinder event | Highest bounded | ASIL-D | 0.15 ms |
| `SparkCalc_Run` | 2 ms / angle-synchronous | 2 ms or per cylinder event | Highest bounded | ASIL-D | 0.12 ms |
| `KnockCtl_Run` | 10 ms task | 10 ms | High | ASIL-D | 0.2 ms |
| `ActuatorGate_Run` | Angle pre-arm ISR | Per event | Highest bounded | ASIL-D | 0.05 ms |

#### Calibration parameters *(all illustrative)*

| Parameter | Meaning | Typical range *(illustrative)* | Safety bounds |
|---|---|---|---|
| `SparkBase_Table[Nrpm][Nload]` | Base spark advance | -10 to 45 deg BTDC *(illustrative)* | Knock + catalyst cap |
| `LambdaTarget_Table` | Target lambda vs load | 0.85-1.05 *(illustrative)* | Smoke and catalyst limit |
| `KnockRetardMax_deg` | Maximum knock retard | 0-25 deg *(illustrative)* | Excess retard triggers limp |
| `InjPeakHold_A` | Injector peak/hold current | 2-6 A peak, 1-2 A hold *(illustrative)* | Driver overcurrent trip |

#### Failure modes and DTC / UDS / J1979

| Failure mode | Detection | Safe reaction | Emission DTC | UDS / Dem handling |
|---|---|---|---|---|
| Injector open / short | Current-window compare | Bank cut + limp torque | `P0300`-`P0304` cylinder misfire *(illustrative)* | `0x19 0x02`/`0x04`; misfire maturity per UN R154 Annex C5 |
| Ignition coil primary fault | Dwell current and burn-time monitor | Cylinder cut + flash MI if catalyst risk | `P0300` *(illustrative)* | `0x19 0x06` extended data; UDS `0x31` coil test in `DIAG_SERVICE` |
| Fuel rail pressure deviation | Rail sensor vs fuel mass model | Derate fuel mass and torque | `P0190`/`P0087` *(illustrative)* | Dem OBD group `0x33`, freeze frame |
| Knock sensor fault | Signal plausibility and noise floor | Conservative spark retard + limp | `P0325` *(illustrative)* | `0x19 0x02`, `0x22` DID for knock counter |

### 5.3 SWC-3 `ObdEmDiag_SW` — Diagnostics and OBD Emissions

**Role / QM (legislated).** Implements OBD monitors, misfire detection, readiness/IUPR bookkeeping, freeze frames and interfaces to AUTOSAR Dem/Dcm/FiM. Domain trace: `ObdMon_SW` in [D1 domain](../domains/01-powertrain-propulsion.md) §6. Legislated monitoring cadence is quoted from [UN R154 Annex C5 §3.3.3.2.1](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) (accessed 2026-12-26): catalyst-protection misfire every 200 revolutions with 5 percent minimum limit and emission-threshold misfire every 1,000 revolutions with 1 percent minimum limit; [UN R83](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf) (accessed 2026-12-26) adds IUPR reporting.

#### Block architecture

```mermaid
flowchart TD
  subgraph INPUTS3["Inputs"]
    CRANK["Crank angular speed and firing events"]
    O2S["Upstream and downstream O2"]
    AUX["Auxiliary DTC and readiness flags"]
    TEMP["Coolant and catalyst temperature"]
    TESTER["UDS and SAE J1979 tester frames"]
  end
  subgraph SWC3["ObdEmDiag_SW QM OS-Application"]
    ENABLE["EnableConditions_Run UN R154 window and masks"]
    MIS["MisfireMon_Run 200 and 1000 revolution windows"]
    CAT["CatMon_Run O2 efficiency"]
    O2MON["O2Mon_Run sensor response"]
    READY["ReadinessIupr_Run status and denominators"]
    FFRAME["FreezeFrame_Run snapshot capture"]
  end
  subgraph BSW["AUTOSAR CP R24-11 BSW"]
    DEM["Dem OBD group 0x33 and event memory"]
    DCM["Dcm UDS and ISO 15031-5 prioritisation"]
    FIM["FiM function inhibition"]
  end
  CRANK --> ENABLE
  O2S --> ENABLE
  AUX --> ENABLE
  TEMP --> ENABLE
  ENABLE --> MIS
  ENABLE --> CAT
  ENABLE --> O2MON
  MIS --> READY
  CAT --> READY
  O2MON --> READY
  MIS --> FFRAME
  CAT --> FFRAME
  FFRAME --> DEM
  READY --> DEM
  DEM --> DCM
  DCM --> TESTER
  DCM --> FIM
```

#### Sequence diagram

```mermaid
sequenceDiagram
  participant TST as "OBD scan tool"
  participant DCM as "Dcm prioritisation"
  participant OBD as "ObdEmDiag_SW"
  participant DEM as "Dem"
  participant MIL as "Malfunction indicator"
  TST->>DCM: Service 01 PID 00 supported PIDs
  DCM->>OBD: Map to OBD DID and status
  OBD-->>DCM: Supported PID bitmap and readiness
  DCM-->>TST: Response 41 PID bitmap
  Note over OBD,DEM: Inject catalyst damaging misfire
  OBD->>OBD: Evaluate 200 revolution window above 5 percent
  OBD->>DEM: Report Dem event with freeze frame
  DEM->>MIL: Command flashing distinct warning mode
  DEM-->>OBD: Pending then confirmed and permanent DTC state
  TST->>DCM: Service 03 confirmed DTCs and service 07 pending DTCs
  DCM->>DEM: Read emission DTC memory
  DEM-->>DCM: P0300 and status byte
  DCM-->>TST: Response 43 DTC bytes
```

#### State machine

```mermaid
stateDiagram-v2
  state "MONITOR_DISABLED" as MONITOR_DISABLED
  state "ENABLE_CONDITIONS_OK" as ENABLE_CONDITIONS_OK
  state "MONITOR_RUNNING" as MONITOR_RUNNING
  state "FDC_ACCUMULATING" as FDC_ACCUMULATING
  state "PENDING_DTC" as PENDING_DTC
  state "CONFIRMED_MIL" as CONFIRMED_MIL
  state "PERMANENT_LOCK" as PERMANENT_LOCK
  [*] --> MONITOR_DISABLED: Conditions not met or variant has no engine
  MONITOR_DISABLED --> ENABLE_CONDITIONS_OK: UN R154 window and coolant and masks OK
  ENABLE_CONDITIONS_OK --> MONITOR_RUNNING: Monitor enabled
  MONITOR_RUNNING --> FDC_ACCUMULATING: Fault detected within 200 or 1000 revolutions
  FDC_ACCUMULATING --> MONITOR_RUNNING: Fault not repeated
  FDC_ACCUMULATING --> PENDING_DTC: Debounce threshold reached
  PENDING_DTC --> CONFIRMED_MIL: Consecutive drive cycle failure and MI activation
  CONFIRMED_MIL --> PERMANENT_LOCK: Confirmation after clear and verification drive cycle
  CONFIRMED_MIL --> MONITOR_RUNNING: Self healing verified
  PERMANENT_LOCK --> MONITOR_DISABLED: OBD clear after monitor pass
```

#### Inputs / outputs

| Direction | Name | Source / sink | Unit / encoding | Protection |
|---|---|---|---|---|
| IN | Firing events, crank speed/load | `AirPathTorq_SW`, GTIM | rpm, crank degrees | Sanity range + enable window |
| IN | Upstream/downstream O2, ECT, catalyst temp | MCAL / `AirPathTorq_SW` | lambda, deg C | Heater and open-circuit checks |
| IN | Assist/enable flags | `InjIgnCtl_SW`, zonal auxiliaries | bitfield | Timeouts |
| OUT | OBD readiness, IUPR, MIL, DTC, freeze frame | Dem/Dcm | ISO 15031-5 PIDs, UDS DTC bytes | Event memory CRC in NvM |
| OUT | Inhibitions | FiM | Function inhibition bitmask | QM-to-ASIL boundary via guarded RTE port |

#### Scheduling *(illustrative)*

| Runnable / task | Trigger | Period | Priority | ASIL | Max WCET |
|---|---|---|---|---|---|
| `EnableConditions_Run` | 100 ms OS task (QM) | 100 ms | Low | QM (legislated) | 0.3 ms |
| `MisfireMon_Run` | 200/1000 revolution window | Event-driven | Medium bounded | QM (legislated) | 0.4 ms |
| `CatMon_Run` / `O2Mon_Run` | 100 ms OS task (QM) | 100 ms | Low | QM (legislated) | 0.3 ms |
| `ReadinessIupr_Run` | 1 s + NvM write cycle | 1 s | Low | QM (legislated) | 0.2 ms |

#### Calibration parameters

| Parameter | Meaning | Value / range | Source |
|---|---|---|---|
| `MisfireCatWindow_rev` | Catalyst protection evaluation window | 200 revolutions; 5 percent minimum limit | [UN R154 Annex C5 §3.3.3.2.1](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf), accessed 2026-12-26 |
| `MisfireEmWindow_rev` | Emission threshold evaluation window | 1,000 revolutions; 1 percent minimum limit | Same clause, accessed 2026-12-26 |
| `MisfireMaxSpeed_rpm` | Upper speed bound of monitoring region | 4,500 min-1 or 1,000 min-1 above highest Type 1 speed, whichever is lower | Same clause, accessed 2026-12-26 |
| `MI_AvgDriveCyclesMax` | Maximum average cycles before MI activation | 10 driving cycles | [UN R154 Annex C5 §3.5.2](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf), accessed 2026-12-26 |
| `RoughRoadMask`, `ShiftMask`, `CrankMask` | Misfire masking windows | OEM calibration *(illustrative)* | [UN R154 Annex C5 §3.2.2.2](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf), accessed 2026-12-26 |

#### Failure modes and DTC / UDS / J1979

| Failure mode | Detection | Safe reaction | Emission DTC | UDS / J1979 service |
|---|---|---|---|---|
| Catalyst efficiency below threshold | Upstream/downstream O2 ratio vs aged model | MI on after maturity, torque unchanged | `P0420` *(illustrative)* | `$03`/`$07`/`$0A`; `0x19 0x02` |
| O2 sensor response slow / open | Switching time and rich/lean lean-in test | Fallback lambda open loop with derate | `P0130`-`P0135` *(illustrative)* | `0x19 0x04` freeze frame |
| Misfire catalyst-damaging | 200-revolution window | Flashing distinct MI and fuel/spark cut per bank | `P0300` *(illustrative)* | `$01` PID `$01` MIL/DTC count; `$03`; `0x19 0x15` permanent |
| IUPR numerator/denominator stuck | Monitor completion audit | Type-approval non-conformance flag | No single DTC *(assumption)* | UN R83 IUPR report |

### 5.4 SWC-4 `EcmSafeSup_SW` — Safety Supervisor and Fuel-Cut Gate

**Role / ASIL:** ASIL-D *(illustrative)*, independent of `AirPathTorq_SW` and `InjIgnCtl_SW` to avoid common-cause loss of torque estimation. Computes an independent air-mass/torque plausibility bound, holds dual-inverted fuel-enable storage, gates the hardware window watchdog and drives the fail-safe fuel/spark cut. Domain trace: `E2E_Guard_SW` / torque supervision in [D1 domain](../domains/01-powertrain-propulsion.md) §4.

#### Block architecture

```mermaid
flowchart TD
  subgraph INPUTS4["Independent inputs"]
    SENS["Dedicated MAP and rpm acquisition"]
    CMD["E2E checked VCU torque command"]
    EST["Torque estimate from AirPathTorq_SW"]
    WD["WdgM and hardware watchdog"]
  end
  subgraph SWC4["EcmSafeSup_SW ASIL-D partition"]
    E2ECHK["E2ECheck_Run CRC counter and freshness"]
    INDEP["IndepTorq_Run conservative air mass bound"]
    CMP["Compare_Run divergence and debounce"]
    GATECTL["GateCtl_Run dual inverted fuel enable"]
    WDGCTL["WdgCtl_Run conditional watchdog service"]
    FAULT["FaultReact_Run limp or fuel cut and Dem"]
  end
  SENS --> INDEP
  CMD --> E2ECHK
  EST --> CMP
  INDEP --> CMP
  E2ECHK --> CMP
  CMP --> GATECTL
  GATECTL --> WDGCTL
  CMP --> FAULT
  GATECTL -->|"fuel_en and fuel_en_inv mismatch"| HWCUT["Hardware fuel and spark cut"]
  WDGCTL -->|"No valid service"| HWCUT
  FAULT --> DEM["Dem enhanced event and NvM log"]
  GATECTL -->|"Dual inverted valid"| INJ["InjIgnCtl_SW actuator gate"]
```

#### Sequence diagram

```mermaid
sequenceDiagram
  participant RTE as "RTE and E2E Transformer"
  participant SUP as "EcmSafeSup_SW"
  participant AIR as "AirPathTorq_SW"
  participant HW as "Power stage and window watchdog"
  participant DEM as "Dem and NvM"
  RTE->>SUP: VCU torque command with E2E CRC and counter
  SUP->>SUP: Verify CRC counter and freshness
  AIR->>SUP: Estimated indicated torque
  SUP->>SUP: Compute independent conservative torque bound
  SUP->>SUP: Compare estimates and check dual inverted storage
  SUP->>HW: Write fuel_en and fuel_en_inv and service watchdog
  Note over RTE,HW: Inject counter freeze and torque estimate divergence
  RTE->>SUP: Stale torque command
  SUP->>HW: Revoke both fuel enables and stop watchdog service
  HW-->>SUP: Hardware fuel and spark cut confirmation
  SUP->>DEM: Report enhanced DTC and security or safety log
```

#### State machine

```mermaid
stateDiagram-v2
  state "ARMED" as ARMED
  state "MONITORING" as MONITORING
  state "LIMP_REQUEST" as LIMP_REQUEST
  state "FUEL_CUT" as FUEL_CUT
  state "WDG_RESET" as WDG_RESET
  [*] --> ARMED: Secure boot and independent supply OK
  ARMED --> MONITORING: Dual inverted storage initialised consistently
  MONITORING --> LIMP_REQUEST: Non-critical divergence or auxiliary loss
  LIMP_REQUEST --> MONITORING: Divergence cleared and reset
  MONITORING --> FUEL_CUT: E2E loss or enable mismatch or watchdog fault
  LIMP_REQUEST --> FUEL_CUT: Fault escalates
  FUEL_CUT --> WDG_RESET: Watchdog expires with service withheld
  FUEL_CUT --> ARMED: IG_OFF and fault conditions cleared
  WDG_RESET --> ARMED: Boot self test and safe state verified
```

#### Inputs / outputs

| Direction | Name | Source / sink | Unit / encoding | Protection |
|---|---|---|---|---|
| IN | Independent MAP, rpm | Dedicated ADC/GTIM path | kPa, rpm | Range + independent supply reference |
| IN | `PT_VCU_TorqueCmd` | RTE E2E Transformer | Nm + CRC + counter | E2E Library + SecOC |
| IN | Estimated indicated torque | `AirPathTorq_SW` | Nm | Divergence threshold |
| OUT | `fuel_en`, `fuel_en_inv`, `spark_en` | `InjIgnCtl_SW` and hardware gate | Dual inverted booleans | Hardware agreement check |
| OUT | Watchdog service trigger, safe-state status | WdgM, Dcm, VCU | Boolean / enum | Service only when no active safety fault |

#### Scheduling *(illustrative)*

| Runnable / task | Trigger | Period | Priority | ASIL | Max WCET |
|---|---|---|---|---|---|
| `E2ECheck_Run` | COM receive + 5 ms task | 5 ms | Highest bounded | ASIL-D | 0.1 ms |
| `IndepTorq_Run` / `Compare_Run` | 10 ms task | 10 ms | High | ASIL-D | 0.3 ms |
| `GateCtl_Run` | Angle pre-arm + 10 ms task | Per event / 10 ms | Highest bounded | ASIL-D | 0.08 ms |
| `FaultReact_Run` | Fault interrupt | Immediate | Highest bounded | ASIL-D | 0.1 ms |

#### Calibration parameters *(all illustrative)*

| Parameter | Meaning | Typical value *(illustrative)* | Safety bound |
|---|---|---|---|
| `E2ETimeout_ms` | Stale command detection | 10 ms | Below FTTI 20 ms |
| `TorqDivergenceMax_pct` | Supervisor vs estimator tolerance | 10 percent *(illustrative)* | Exceedance starts debounce |
| `FuelCutDebounce_ms` | Divergence debounce | 20 ms *(illustrative)* | Zero for enable mismatch |
| `LimpTorqueCap_pct` | Limp-home torque ceiling | 40-60 percent *(illustrative)* | OEM HARA to confirm |

#### Failure modes and DTC / UDS / J1979

| Failure mode | Detection | Safe reaction | DTC | UDS / Dem handling |
|---|---|---|---|---|
| E2E CRC/counter failure or timeout | E2E Library status | Fuel/spark cut or limp | `U0100` *(illustrative)* | `0x19 0x02` network DTC, `0x19 0x04` snapshot |
| `fuel_en` / `fuel_en_inv` disagreement | Hardware and software read-back | Immediate hardware cut and WDG no-service | `P1Axx` enhanced *(illustrative)* | `0x19 0x06` extended data |
| Independent torque estimate divergence | `Compare_Run` with debounce | Limp cap then fuel cut | `P1Axx` enhanced *(illustrative)* | Dem event with DFC, NvM safety log |
| Watchdog service fault / CPU hang | Window watchdog expiry | Hardware reset into `ARMED` safe state | `U0100` / vendor-specific *(illustrative)* | NvM reset-reason DID via `0x22` |

---

## 6. Consolidated DTC / UDS / SAE J1979 Interface Matrix

| Service protocol | Service / subfunction | `ECU-PT-ECM` use | Standard anchor (accessed 2026-12-26) |
|---|---|---|---|
| UDS | `0x10` DiagnosticSessionControl | Default / extended / programming session; unlock diagnostic functions | [ISO 14229-1](https://www.iso.org/standard/72439.html) |
| UDS | `0x11` ECUReset | Controlled reset after safe-state verification | [ISO 14229-1](https://www.iso.org/standard/72439.html) |
| UDS | `0x14` ClearDiagnosticInformation | Clear non-permanent DTCs; OBD permanent DTC cleared only after monitor pass | [ISO 14229-1](https://www.iso.org/standard/72439.html), [UN R154 Annex C5 §3.6](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) |
| UDS | `0x19 0x01/0x02/0x04/0x06/0x14/0x15` | DTC count, status mask, snapshot, extended data, fault detection counter, permanent status | [ISO 14229-1](https://www.iso.org/standard/72439.html), [Dem SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) |
| UDS | `0x22` / `0x2E` Read/WriteDataByIdentifier | VIN/calibration ID, air-mass and torque DIDs; signed calibration writes with speed interlock | [ISO 14229-1](https://www.iso.org/standard/72439.html) |
| UDS | `0x27` / `0x29` SecurityAccess / Authentication | Seed-key and certificate-based unlock for calibration and routines | [CP R24-11 Release Overview](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf), [ISO 14229-1](https://www.iso.org/standard/72439.html) |
| UDS | `0x31` RoutineControl | Injector/coil bench test, misfire self-test, OTA dependency check, only with engine stopped and HV de-energised where hybrid | [ISO 14229-1](https://www.iso.org/standard/72439.html) |
| SAE J1979 / ISO 15031-5 | `$01` PID `$00` / `$01` and live PIDs | Supported PID bitmap, DTC count and MIL status, live lambda/air mass/rpm | [SAE J1979_202505](https://www.sae.org/standards/j1979_202505-e-e-diagnostic-test-modes), [ISO 15031-5](https://www.iso.org/standard/66368.html) |
| SAE J1979 / ISO 15031-5 | `$03`, `$04`, `$07`, `$0A` | Confirmed DTCs, clear, pending DTCs, permanent DTCs | [ISO 15031-5](https://www.iso.org/standard/66368.html) |
| OBD DTC catalogue | `P0300`, `P0101`, `P0325`, `P0420`, `U0100` *(illustrative selections)* | Mapped via SAE J2012-DA to Dem OBD group `0x33` | [Dem SWS R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), [SAE J1979_202505](https://www.sae.org/standards/j1979_202505-e-e-diagnostic-test-modes) |

---

## Reality Cross-Check

**Production reality**

- Modern combustion and hybrid powertrains commonly consolidate engine and transmission control into a single powertrain controller (`ECU-PT-PCM` in the catalogue) or integrate fuel injection into the engine ECU; a standalone `ECU-PT-ECM` plus standalone `ECU-PT-FIC` is a valid but not universal split. `REQ-ECM-CFG-002` prevents duplicate torque authority in merged variants.
- Real engine ECUs are `EDGE-LOCAL` and crank-synchronous: angle-based interrupts and direct injector/coil drivers are not migratable to a zone controller or central HPC without losing deterministic ignition timing. This confirms `G1`/`G5`.
- AUTOSAR CP R24-11 is real and current in the release line; DCM explicitly handles both UDS and SAE J1979 with protocol prioritisation so legislated emission requests win over enhanced diagnostics, Dem added `FunctionalGroupIdentifier 0x33` (OBD), and E2E Library profiles are documented for use up to ASIL D while placing responsibility for profile adequacy on the system designer ([CP R24-11 Release Overview](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf), [E2E Library SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26).
- UN R154 Annex C5 §3.3.3.2.1 specifies concrete misfire monitoring cadence (200 revolutions / 5 percent catalyst protection; 1,000 revolutions / 1 percent emission threshold) and §3.5.2 rejects strategies averaging more than 10 driving cycles for MI activation; UN R83 adds IUPR statistical reporting ([UN R154](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf), [UN R83](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf), accessed 2026-12-26).

**Contradictions and scope limits**

- `ECU-PT-ECM` does not exist in `VAR-CEV-001` (pure BEV). Claiming OBD readiness or combustion PIDs on that variant would be false; `REQ-ECM-CFG-001`/`004` require compile-time exclusion.
- UN R154/83 OBD and IUPR apply to combustion and hybrid variants only; they are not valid acceptance criteria for pure BEV. Conversely, UN R180 battery durability is owned by `ECU-PT-BMS`, not `ECM`.
- Treating `ObdEmDiag_SW` as ASIL-D contradicts typical partitioning: OBD monitors are QM/legislated and must not share scheduling or memory partitions with ASIL-D fuel/spark control (`REQ-ECM-SAF-005`).
- ISO 14229-1:2020 has been withdrawn and replaced by ISO 14229-1:2026 ([ISO catalogue](https://www.iso.org/standard/72439.html), accessed 2026-12-26); service semantics used here are stable, but conformance test plans must target the revision mandated by the programme.
- AUTOSAR CP R24-11 Dcm does not support UDS `0x84` SecuredDataTransmission and has no multi-channel Dcm instance per ECU; authentication beyond `0x27`/`0x29` must be designed inside this constraint ([DCM SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), accessed 2026-12-26).

**Illustrative assumptions requiring evidence**

- ASIL-D assignment, 20 ms FTTI, 10 ms E2E timeout, 20 ms debounce, 10 percent torque divergence, 40 percent limp cap, 2-10 ms CAN FD and 20-100 ms LIN cycles, 8-15 W power, -40 to +105 deg C ambient, 2 MB Flash / 256 KB RAM and all calibration numeric ranges are *(illustrative)* or *(assumption)*, not OEM-confirmed.
- `EcmSafeSup_SW` assumes an independent sensor/reference path and supply that survive a single-point failure of `AirPathTorq_SW`; this requires hardware FMEA and fault-injection proof at `STP-ECM-002`.
- SecOC key provisioning, HSM key hierarchy and OTA anti-rollback counters assume D8 infrastructure and are not specified here.
- Specific DTC numbers (`P0101`, `P0300`, `P0420`, `U0100`, `P1Axx`) are illustrative representatives mapped to SAE J2012-DA; the final OEM DTC matrix and FTB assignment are open.

**Calibration and verification gaps (open ledger)**

1. OEM HARA/FTA to confirm `SG-ECM-001` ASIL, FTTI split across `ECM`, `VCU`/`HCU` and injector driver hardware trip.
2. Air-charge volumetric efficiency, torque model and friction-torque calibration across altitude, fuel quality, ageing and EGR dilution.
3. Injector peak/hold, rail-pressure compensation, spark/knock maps and catalyst-thermal protection curves per engine family.
4. Misfire masking windows for rough roads, shifts, cold start and stop-start restarts inside the UN R154 monitoring region; cylinder-specific vs. aggregate DTC policy.
5. Catalyst and O2 monitor ageing thresholds, IUPR numerator/denominator triggers and permanent-DTC clearing policy under UN R83.
6. Limp-home torque caps, cylinder deactivation strategy and driver-warning timing for each fault class.
7. E2E profile selection and SecOC freshness window with network-wide bit-error and gateway latency analysis (AUTOSAR E2E Library explicitly assigns profile adequacy proof to the user).
8. UDS DID/RID allocation, security-level policy (`0x27`/`0x29`), speed/temperature interlocks and XCP calibration authentication.
9. Cold-crank hold-up capacitance, quiescent-current allocation under zone eFuse budget, and under-hood thermal soak margin.
10. Zonal auxiliary heartbeat and passive-safe timing for `ECU-PT-TC`, `ECU-PT-EGR`, `ECU-PT-SCR`, `ECU-PT-AEX` and `ECU-PT-FUEL`.

---

## References

1. ISO 26262-6:2018 — Road vehicles, Functional safety, Part 6: Product development at the software level (SSR, architectural design principles, unit and integration verification), [iso.org/standard/68388.html](https://www.iso.org/standard/68388.html) — accessed 2026-12-26.
2. AUTOSAR CP R24-11 — Classic Platform Release Overview (DCM/Authentication 0x29, Dem OBD group 0x33, E2E Profile 76, J1939 safety handler), [AUTOSAR_CP_TR_ReleaseOverview.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf) — accessed 2026-12-26.
3. AUTOSAR CP R24-11 — Specification of Diagnostic Event Manager (Dem, UDS and SAE J1979 path, OBD functional group), [AUTOSAR_CP_SWS_DiagnosticEventManager.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) — accessed 2026-12-26.
4. AUTOSAR CP R24-11 — Specification of Diagnostic Communication Manager (protocol prioritisation, service limits), [AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) — accessed 2026-12-26.
5. AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library (ASIL-D capability, profiles, E2E Transformer), [AUTOSAR_CP_SWS_E2ELibrary.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) — accessed 2026-12-26.
6. AUTOSAR Foundation R24-11 — Requirements on Diagnostics (parallel OBD and UDS processing, ISO 14229-2), [AUTOSAR_FO_RS_Diagnostics.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Diagnostics.pdf) — accessed 2026-12-26.
7. SAE J1979_202505 — E/E Diagnostic Test Modes (SAE J1979 / ISO 15031-5 set, J1979-DA and J2012-DA), [sae.org/standards/j1979_202505-e-e-diagnostic-test-modes](https://www.sae.org/standards/j1979_202505-e-e-diagnostic-test-modes) — accessed 2026-12-26.
8. ISO 15031-5:2015 — Emissions-related diagnostic services (Service $01 PID $00/$01, $03, $04, $07, $0A), [iso.org/standard/66368.html](https://www.iso.org/standard/66368.html) — accessed 2026-12-26.
9. ISO 14229-1:2020 — Unified diagnostic services, Application layer (withdrawn, superseded by ISO 14229-1:2026; UDS service catalogue), [iso.org/standard/72439.html](https://www.iso.org/standard/72439.html) — accessed 2026-12-26.
10. UNECE UN Regulation No. 154, Revision 3 Amendment 1 — WLTP and Annex C5 OBD (misfire windows, MI modes, DTC storage), [R154r3am1E_0.pdf](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) — accessed 2026-12-26.
11. UNECE UN Regulation No. 154, Revision 2 Amendment 2 — OBD definitions and Annex C5 monitoring requirements, [R154r2am2e.pdf](https://unece.org/sites/default/files/2025-05/R154r2am2e.pdf) — accessed 2026-12-26.
12. UNECE UN Regulation No. 83 — Criteria emissions, OBD and in-use performance requirements (IUPR), [R083r5am17e.pdf](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf) — accessed 2026-12-26.
13. ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering, [iso.org/standard/70918.html](https://www.iso.org/standard/70918.html) — accessed 2026-12-26.

