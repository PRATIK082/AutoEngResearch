# ECU-PT-FCU ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fcu.md).

# ECU-PT-FCU — Hydrogen Fuel-Cell System Controller (FCU) Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-PT-FCU` · **Canonical name:** Hydrogen Fuel-Cell System Controller (FCU) · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook
**Baseline / provenance:** [COVERAGE_MANIFEST.md](./COVERAGE_MANIFEST.md) Wave B addition `DERIVED` from [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 14, §6 row 14 and §7.1 (`P1`, `Forward-looking`, `D1`); anchored to [UN R134 Rev.1](https://unece.org/sites/default/files/2025-03/R134r1e.pdf) and [EUR-Lex UN R134](https://eur-lex.europa.eu/eli/reg/2019/795/oj/eng), accessed 2026-12-26, plus [ISO 14687:2019](https://www.iso.org/standard/70398.html) hydrogen fuel quality
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) · **Reality ledger:** [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) · **Gap anchor:** [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 14, §6 row 14 (Open)
**Governing documents:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md)
**Date / evidence access:** 2026-12-26 · **V-Model gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA/TARA, UN R134 type-approval authority, H2-sensor calibration and fuel-cell stack supplier sign-off *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-FCU` is the **hydrogen fuel-cell system controller** that owns proton-exchange-membrane (PEM) stack operating point, anode hydrogen recirculation and purge, cathode air compression and humidification, hydrogen leak and storage-pressure supervision, fuel shut-off isolation and vent actuation, stack power limiting toward the HV bus, and UN R134 hydrogen-fuel safety fault response including post-crash fuel-system integrity. It is a dedicated `EDGE-LOCAL` ASIL-D safety controller in a hydrogen FCEV programme: it is **not** a variant of `ECU-PT-ECM` (ICE combustion), `ECU-PT-HCU` (hybrid supervisor) or `ECU-PT-BMS` (battery RESS master), and it never delegates hydrogen isolation or leak-shutdown to a `ZCU` or central `HPC`.

**Why a separate canonical ID is required.** [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 14 records that the 20 canonical D1 IDs cover ICE, HEV and BEV only, and that no ID owns FCEV stack air/hydrogen recirculation, purge, humidification and fault response mandated by UN R134 hydrogen-fuel safety; §6 row 14 keeps `FCEV stack pressure, hydrogen leak detection, purge and UN R134 post-crash fuel-system integrity` as an **Open** calibration and evidence gap shared with `ECU-PT-HV-JB`. `ECU-PT-HV-JB` owns HV contactors and HVIL; `ECU-PT-BMS` owns battery limits and isolation resistance monitoring; `ECU-PT-VCU` owns vehicle torque/energy arbitration; `ECU-EN-DCDC` owns the DC/DC power stage. None of these supervises compressed-hydrogen storage pressure, tank temperature, hydrogen concentration sensors, anode purge, cathode stoichiometry or the UN R134 fuel-system shut-off valves. `ECU-PT-FCU` supplies that single approval-bound hydrogen safety and stack-control authority.

**Working concept in one paragraph.** After HSM-backed authenticated secure boot and signed variant/type-approval dataset binding, `SWC-PT-FCU-H2SENS` acquires tank pressure and temperature, hydrogen concentration channels, fuel-line pressure and downstream-layer stack voltage/current evidence over isolated CAN FD and PSI5/analogue front-ends with AUTOSAR E2E and SecOC freshness on bus PDUs, rejecting stale or unauthenticated frames fail-silent. `SWC-PT-FCU-STACK` closes the cathode air stoichiometry, humidification and back-pressure loops and schedules anode recirculation/purge to prevent flooding and hydrogen starvation while keeping anode purge hydrogen below calibrated concentration limits *(assumption)*. `SWC-PT-FCU-PWR` computes stack current and power limits from stack health, H2 availability, thermal margin and HV bus requests from `ECU-PT-VCU`, `ECU-PT-BMS` and `ECU-EN-DCDC`, and publishes E2E-protected limits. `SWC-PT-FCU-SAFE` is the independent ASIL-D supervisor that monitors every leak, over-pressure, under-pressure, over-temperature, air-starvation and crash input; on a confirmed hazard it de-energises the stack contactor path via `ECU-PT-HV-JB`, closes the hydrogen shut-off valves, commands safe-direction venting and inhibits stack restart until an authenticated fault-clear at standstill, implementing the UN R134 hydrogen-fuel safety response and post-crash integrity claim. `SWC-PT-FCU-DIA` owns Dem/DCM, DTC and freeze-frame storage, `0x27` SecurityAccess versus `0x29` Authentication gates under ISO 14229-1:2026, hydrogen sensor calibration routines and append-only type-approval evidence logging. ISO 14687:2019 defines hydrogen fuel quality at the dispensing boundary; the FCU has no onboard gas chromatograph and infers off-spec fuel from stack-voltage degradation, purge burden and anode-tail-gas behaviour *(assumption)*. On any sensor disagreement, supervision timeout or valve feedback mismatch, `ECU-PT-FCU` fails **fail-safe** into hydrogen isolation plus zero stack power with battery-only limp-home arbitration delegated to `ECU-PT-VCU` and `ECU-PT-BMS` *(assumption)*; a hydrogen leak never results in an attempted restart or an unvented purge.

### 1.1 Placement gate G1–G5 decision for `ECU-PT-FCU`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-FCU` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Triggered.** Hydrogen leakage, tank over-pressure and stack air starvation require deterministic fuel shut-off, vent actuation and stack contactor opening within a bounded FTTI *(illustrative)*; valve and leak paths cannot depend on bus scheduling | Retain on `EDGE-LOCAL` lockstep MCU with independent safety supply, external watchdog, hardware leak-interrupt and direct shut-off valve drivers with passive-safe spring-close |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Partially triggered** for humidifier water valve, coolant and cabin HVAC coordination only | Regional auxiliaries may sit on `ZCU-FR` / `ECU-PT-TMS` with heartbeat and passive-safe defaults; **all** H2 shut-off, vent, leak and stack isolation I/O stays local to `ECU-PT-FCU` |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Triggered** for energy split between fuel cell and HV battery and for thermal policy | `HPC-CENTRAL` and `ECU-PT-VCU` may request target stack power; `ECU-PT-FCU` retains final ASIL-D stack-current and hydrogen-isolation authority with local fallback |
| `G4` | Shared / split logic with supervisor | **Triggered.** Split across `ECU-PT-FCU` (H2 safety + stack), `ECU-PT-HV-JB` (contactors/HVIL), `ECU-PT-BMS` (RESS limits), `ECU-EN-DCDC` (power conversion), `ECU-CH-CRASH` (crash signal) and `ECU-PT-VCU` (vehicle arbitration) | Explicit `**Implements**:` ownership firewall; `ZCU` and `HPC` forbidden from commanding H2 shut-off valves, vent valves, stack contactors or UN R134 post-crash integrity status |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered.** PEM stack purge/humidification maps, membrane-degradation estimators and UN R134 type-approval calibration datasets are supplier- and authority-frozen | Signed, version-locked calibration dataset bound at secure boot; OTA/calibration updates require UN R156 01 series RXSWIN, A/B slots and anti-rollback |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | Dedicated `EDGE-LOCAL` fuel-system control board with isolated LV/HV and intrinsically safe H2-sensor analogue front-end; location near tank/stack bay with sealed enclosure *(assumption)* | Wave B `DERIVED` addition; no hardware row exists in [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) because the 153-entry baseline has ICE/HEV/BEV D1 coverage only |
| SoC class | `AURIX TC3x/TC4x` class 32-bit lockstep MCU + HSM with independent safety watchdog and dual-channel valve low-side/high-side drivers *(illustrative selection)* | ASIL-D safety supervisor and ASIL-B/D stack-control partitions with MPU/Freedom-From-Interference (FFI) separation; QM type-approval evidence logging partition *(assumption)* |
| Stack | AUTOSAR Classic Platform R24-11 with E2E Profile 4 / Profile 11, SecOC on CAN FD, Dem, Dcm, FiM, NvM, WdgM and safe-state watchdog; PSI5 or isolated analogue for hydrogen concentration sensors and tank pressure; CAN FD to `ECU-PT-HV-JB`, `ECU-PT-BMS`, `ECU-EN-DCDC`, `ECU-PT-VCU`, `ECU-CH-CRASH`; UDS on DoCAN/DoIP via `ECU-NW-CGW`; SOME/IP **not** used in hydrogen safety or stack-control loops (`G-11`, `G-15`) | E2E profile-by-payload per [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) and SecOC per [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26 |
| Power / thermal envelope | 12 V nominal LV supply, 9–16 V functional range *(illustrative)*; 4–10 W typical / 15 W peak *(assumption)*; -40..+85 deg C sealed board ambient *(illustrative)*; valve drivers survive `PWR-LV-CRITICAL` cold-crank dip via hold-up capacitance *(assumption)* | Hydrogen sensors and shut-off valves must reach passive-safe state even during undervoltage; HV-LV galvanic isolation follows [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) and [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) (>= 100 ohm/V DC, >= 500 ohm/V AC) |
| Memory / CPU budget | 2–4 MB Flash and 256–512 KB RAM *(assumption)*; 16–32 kB NvM for purge counters, stack-degradation history, H2-sensor calibration and append-only safety event journal *(assumption)*; safety task set <= 55 percent CPU at 10 ms cage *(assumption)* | Static allocation only; dual-inverted valve-command storage and CRC-protected NvM journal; 10–30 percent Flash headroom for A/B signed calibration *(assumption)* |
| Safety target | ASIL-D *(illustrative pending OEM HARA)* for hydrogen leak shutdown, tank over-pressure, valve feedback and post-crash isolation; ASIL-B *(illustrative)* for stack operating-point and purge control; QM (legislated) for type-approval evidence; ISO 26262-9:2018 Clause 5.4.9 / Table 1 SEooC-FFI and safety-element interaction caveats apply | ISO 21448:2022 SOTIF informs false-negative leak detection and sensor drift *(assumption)*; UN R134 provides the hydrogen-specific type-approval basis rather than an ASIL assignment |
| Security target | SEC P0 under ISO/SAE 21434 and UN R155 [2025/5]; UN R156 01 series (in force 2026-06-04) for signed purge/H2-calibration datasets and RXSWIN-relevant stack software | Valve command and safety-event journal are integrity-protected; diagnostic writes gated by `0x29` Authentication (preferred) or `0x27` SecurityAccess (legacy) per ISO 14229-1:2026 |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md); `ECU-PT-FCU` is instantiated **only** in a hydrogen FCEV derivative, which is an out-of-baseline forward-looking programme *(assumption)*.

| Variant | `ECU-PT-FCU` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | **FCU inactive.** Battery-electric only; no compressed-H2 storage, no stack, no H2 leak channels | No FCU hardware or SWC instantiation; signed variant binding excludes `ECU-PT-FCU` from the CAN FD routing table |
| `VAR-PSUV-001` (Premium SUV) | Optional FCEV range-extender derivative *(assumption)*: single PEM stack, 700 bar *(assumption)* compressed-H2 tank set, hybrid battery buffer; full UN R134 safety chain | All 5 SWCs active; passenger-car H2 concentration thresholds, tank pressure/temperature map, purge schedule and UN R134 post-crash integrity evidence |
| `VAR-CVAN-001` (Commercial van) | FCEV fleet derivative *(assumption)*: higher stack duty cycle, longer purge intervals and depot H2 leak-monitoring readout; extended durability journal | All 5 SWCs active; extended NvM degradation and event-journal depth, fleet warning text set, depot authenticated calibration path |

**Trace:** `REQ-PT-FCU-CFG-001`..`003`, `REQ-PT-CFG-001`, `UC-FCU-01`..`06`, [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md).

---

## 2. Use-Case Catalogue (`UC-FCU-01..06`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-FCU-01` Hydrogen leak check, stack startup and controlled activation | `ECU-PT-FCU`, `ECU-PT-HV-JB`, `ECU-EN-DCDC`, `ECU-PT-VCU` | Driver `IG_ON` / `READY` request in an FCEV | Tank pressure and temperature plausible; all H2 concentration channels below warning threshold *(illustrative)*; shut-off valves feedback closed/open as commanded; stack contactor open | Pre-start H2 leak check passes; anode/cathode purged, humidification Ready, ramp to stack power limit authorised with E2E to `ECU-EN-DCDC` and `ECU-PT-VCU` | On any leak or valve-feedback fault, keep valves closed, stack contactor open and no purge; report `FC_UNAVAILABLE` | `REQ-PT-FCU-FUN-001`, `REQ-PT-FCU-SAF-001`, `REQ-PT-FCU-PERF-001` |
| `UC-FCU-02` Anode recirculation, purge and water management | `SWC-PT-FCU-STACK`, `SWC-PT-FCU-H2SENS`, `ECU-PT-TMS` | Stack current demand, anode pressure drop or flooding indicator *(assumption)* | Recirculation blower and purge valve feedback valid; stack voltage/current plausible; H2 availability confirmed | Anode stoichiometry and membrane hydration maintained; purge valve duty bounded so vented H2 stays within calibrated envelope *(assumption)*; purge event logged | On purge-valve stuck-open or recirculation loss, command fuel shut-off valves closed, inhibit stack current, request safe vent and log `FcuPurgeFault` | `REQ-PT-FCU-FUN-002`, `REQ-PT-FCU-ENV-003`, `REQ-PT-FCU-DIA-004` |
| `UC-FCU-03` Hydrogen leak, over-pressure or air-starvation shutdown | `SWC-PT-FCU-SAFE`, `ECU-PT-HV-JB`, `ECU-PT-VCU`, `HPC-COCKPIT` | H2 concentration above limit, tank over-pressure / PRD event, fuel-line pressure loss or cathode air starvation | Independent hardware leak interrupt and ASIL-D supervisor live; valve drivers default spring-closed; stack contactor path independent of `HPC` | Shut-off valves closed, stack contactor opened through `ECU-PT-HV-JB`, safe-direction vent enabled, driver warning issued; restart inhibited until authenticated clear | Fail-safe hydrogen isolation and zero stack power; battery-only limp-home arbitration by `ECU-PT-VCU` *(assumption)* | `REQ-PT-FCU-FUN-003`, `REQ-PT-FCU-SAF-002`, `REQ-PT-FCU-PERF-002` |
| `UC-FCU-04` UN R134 post-crash fuel-system integrity and leak-tightness supervision | `ECU-CH-CRASH`, `ECU-PT-FCU`, `ECU-PT-HV-JB`, `ECU-PT-BMS` | Crash signal or restraint deployment from `ECU-CH-CRASH` | E2E/SecOC crash PDU authenticated; H2 tank pressure/temperature and leak channels sampled on independent supply | Hydrogen shut-off valves closed, stack isolated, post-crash integrity state latched with timestamped sensor snapshot and UN R134 evidence record; no automatic restart; inspection-clear required | Fail-safe isolation and latched integrity event; no purge or vent command that could feed a leak downstream of damaged lines *(assumption)* | `REQ-PT-FCU-FUN-004`, `REQ-PT-FCU-SAF-003`, `REQ-PT-FCU-DIA-005` |
| `UC-FCU-05` Stack power derate and hybrid energy arbitration | `ECU-PT-VCU`, `ECU-PT-FCU`, `ECU-PT-BMS`, `ECU-EN-DCDC`, `ECU-PT-TMS` | Low tank pressure, stack degradation, coolant temperature rise or HV bus charge-power limit | E2E-protected power request and BMS/DC/DC limits valid; stack voltage per cell within calibrated window *(assumption)* | `SWC-PT-FCU-PWR` issues E2E-protected stack current limit; `ECU-EN-DCDC` tracks it; `ECU-PT-VCU` redistributes propulsion demand to battery/motor path | On limit disagreement or E2E failure, stack current limit zero; `ECU-PT-VCU` falls back to battery-only propulsion | `REQ-PT-FCU-FUN-005`, `REQ-PT-FCU-IF-002`, `REQ-PT-FCU-PERF-003` |
| `UC-FCU-06` Authenticated H2 sensor calibration, purge routine and signed OTA dataset | Authorised tester, OTA backend, `ECU-SY-UCM`, `ECU-PT-FCU` | UDS `0x2E` calibration write, `0x31` purge/leak self-test or UN R156 01 series RXSWIN update | Standstill and stack-off interlock; `0x29` Authentication (preferred) or `0x27` SecurityAccess passed; A/B slot verified | Calibration or software activated with anti-rollback; purge counters and append-only safety journal preserved; safe-state test passes before return to service | Roll back to last known-good signed slot; keep hydrogen valves closed and stack disabled on failed verification | `REQ-PT-FCU-SEC-003`, `REQ-PT-FCU-SEC-004`, `REQ-PT-FCU-DIA-004` |

---

## 3. Mandatory Requirement Types (8 Groups, 36 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Every row traces to canonical D1 IDs in [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md), to [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 14 / §6 row 14 and to `ECU-PT-FCU` placement gates `G1`..`G5`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FCU-FUN-001` | `SYS.2` | `ECU-PT-FCU` shall perform a pre-start hydrogen leak, storage-pressure and valve-feedback plausibility check before authorising stack activation, and shall issue an E2E-protected stack power request only when all channels pass | UN R134 hydrogen-fuelled vehicle safety basis; no stack energisation with unverified fuel containment | ASIL-D *(illustrative pending OEM HARA)* / P0 | [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 14; `G1`, `G5`; `ECU-PT-HV-JB` | `ATP-FCU-001`, `ITP-FCU-001` | `UC-FCU-01` |
| `REQ-PT-FCU-FUN-002` | `SWE.1` | `ECU-PT-FCU` shall regulate anode hydrogen recirculation and purge, cathode air stoichiometry, humidification and stack back-pressure to maintain membrane hydration and prevent hydrogen starvation or flooding within calibrated envelopes *(assumption)* | Covers the FCEV recirculation, purge and humidification gap in discovery §2 row 14 | ASIL-B *(illustrative)* / P0 | [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 14; `G5`; `ECU-PT-TMS` | `ATP-FCU-001`, `UTP-FCU-002` | `UC-FCU-02` |
| `REQ-PT-FCU-FUN-003` | `SYS.1` | On confirmed hydrogen leak, tank over-pressure, line under-pressure, air starvation or supervision loss, `ECU-PT-FCU` shall close hydrogen shut-off valves, open the stack contactor path via `ECU-PT-HV-JB`, enable safe-direction venting and inhibit restart until authenticated clear | UN R134 hydrogen leak detection and fuel-system isolation obligation | ASIL-D *(illustrative)* / P0 | [UN R134 Rev.1](https://unece.org/sites/default/files/2025-03/R134r1e.pdf); `REQ-PT-HV-JB-SAF-001`; `G1` | `ATP-FCU-002`, `STP-FCU-001` | `UC-FCU-03` |
| `REQ-PT-FCU-FUN-004` | `SYS.2` | On a crash or restraint signal from `ECU-CH-CRASH`, `ECU-PT-FCU` shall latch a UN R134 post-crash fuel-system integrity state with timestamped pressure, temperature and leak-sensor snapshot and inhibit automatic stack restart | Discovery §6 row 14 post-crash integrity evidence gap; UN R134 crash integrity requirements | ASIL-D *(illustrative)* / P0 | [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §6 row 14; `ECU-CH-CRASH` | `ATP-FCU-002`, `STP-FCU-002` | `UC-FCU-04` |
| `REQ-PT-FCU-FUN-005` | `SWE.1` | `ECU-PT-FCU` shall compute stack current and power limits from tank pressure, stack voltage/current health, thermal margin, `ECU-PT-BMS` HV limits and `ECU-PT-VCU` demand, and publish E2E-protected limits to `ECU-EN-DCDC` | Prevents over-current, starvation and HV bus conflict in hybrid FCEV operation | ASIL-B *(illustrative)* / P0 | `REQ-PT-VCU-FUN-001`, `REQ-PT-BMS-FUN-003`, `REQ-EN-DCDC-FUN-001`; `G3`, `G4` | `ATP-FCU-003`, `ITP-FCU-003` | `UC-FCU-05` |
| `REQ-PT-FCU-FUN-006` | `SWE.1` | On evidence conflict, sensor disagreement or valve-feedback mismatch, `ECU-PT-FCU` shall fail safe into hydrogen isolation and zero stack power, reporting `FC_UNAVAILABLE` to `ECU-PT-VCU` without requesting unvented purge | Fail-safe dominance of hydrogen containment over availability | ASIL-D *(illustrative)* / P0 | `REQ-PT-FCU-SAF-002`; `G1`, `G4` | `STP-FCU-001`, `UTP-FCU-001` | `UC-FCU-01`, `UC-FCU-03` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FCU-PERF-001` | `SYS.2` | Hydrogen leak and tank-pressure acquisition shall run on a 10 ms periodic cage with hardware interrupt path *(illustrative)*; stack air/purge control shall run at 20 ms *(illustrative)*; power-limit publication at 10 ms *(illustrative)* | Deterministic containment reaction with bounded stack-control jitter | ASIL-D / ASIL-B *(illustrative)* / P0 | `REQ-PT-PERF-006`; `G1`, `G5` | `STP-FCU-001`, `ITP-FCU-001` | `UC-FCU-01`, `UC-FCU-02` |
| `REQ-PT-FCU-PERF-002` | `SYS.1` | From a confirmed hydrogen leak or crash signal to shut-off valve close command and stack contactor open request, the end-to-end FTTI shall be below 50 ms *(illustrative pending OEM HARA and UN R134 fault-response calibration)* | Bounds escaped hydrogen mass and HV arc risk | ASIL-D *(illustrative)* / P0 | [UN R134 Rev.1](https://unece.org/sites/default/files/2025-03/R134r1e.pdf); `REQ-PT-FCU-SAF-002`; `G1` | `ATP-FCU-002`, `STP-FCU-001` | `UC-FCU-03`, `UC-FCU-04` |
| `REQ-PT-FCU-PERF-003` | `SWE.2` | Stack power-limit request shall be updated within 20 ms *(illustrative)* of an `ECU-PT-BMS` or `ECU-PT-VCU` E2E-valid limit change, and stale or MAC-failed PDUs shall be rejected within one 10 ms cage *(illustrative)* | Prevents DC/DC over-current and stale demand | ASIL-B / SEC P0 *(illustrative)* / P1 | `REQ-PT-BMS-IF-001`; `ECU-EN-DCDC` | `ITP-FCU-003`, `UTP-FCU-001` | `UC-FCU-05` |
| `REQ-PT-FCU-PERF-004` | `SWE.3` | Safety supervisor WCET shall be below 35 percent of the 10 ms host budget *(assumption)* with measured FFI from stack-control and logging tasks under ISO 26262-4 | Guarantees containment reaction under worst-case purge and diagnostic load | ASIL-D *(illustrative)* / P1 | `REQ-PT-PERF-006`; `G1` | `STP-FCU-003`, `UTP-FCU-003` | `UC-FCU-03` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FCU-SAF-001` | `SYS.1` | Safety Goal `SG-PT-FCU-001`: a single fault in hydrogen sensing, valve drive, purge or stack control shall not lead to an uncontrolled hydrogen release, stack over-pressure or uncommanded stack energisation; safe state is shut-off valves closed, stack isolated, safe-direction vent enabled *(illustrative pending OEM HARA)* | ISO 26262 goal-derived ASIL (G-01) combined with UN R134 hydrogen-fuel hazard | ASIL-D *(illustrative)* / P0 | [UN R134 Rev.1](https://unece.org/sites/default/files/2025-03/R134r1e.pdf); ISO 26262-3:2018; `G1` | `ATP-FCU-002`, `STP-FCU-001` | `UC-FCU-03`, `UC-FCU-04` |
| `REQ-PT-FCU-SAF-002` | `SYS.2` | TSR `TSR-PT-FCU-01`: hydrogen concentration, tank pressure and crash evidence shall be monitored by an ASIL-D path with independent power and watchdog supervision, and shut-off valve commands shall use dual-inverted words with independent read-back | Single-fault tolerance and stuck-at detection on containment actuators | ASIL-D *(illustrative)* / P0 | `REQ-PT-FCU-SAF-001`; `ECU-PT-HV-JB`; ISO 26262-9:2018 Clause 5.4.9 / Table 1 | `STP-FCU-001`, `ITP-FCU-004` | `UC-FCU-03` |
| `REQ-PT-FCU-SAF-003` | `SYS.2` | TSR `TSR-PT-FCU-02`: post-crash isolation shall be latched in CRC-protected NvM, and an automatic stack restart after a crash or leak event shall be prohibited without authenticated service clear and verified leak-free state | Prevents latent re-energisation after collision damage | ASIL-D *(illustrative)* / P0 | [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §6 row 14; `ECU-CH-CRASH` | `ATP-FCU-002`, `STP-FCU-002` | `UC-FCU-04`, `UC-FCU-06` |
| `REQ-PT-FCU-SAF-004` | `SWE.1` | SSR `SSR-PT-FCU-01`: all hydrogen-relevant bus PDUs shall pass E2E CRC, live counter and timeout checks plus SecOC MAC/freshness before use in stack control or safety arbitration; valve drive uses direct hardware feedback independent of CAN FD | AUTOSAR E2E black-channel and SecOC replay detection with local actuator feedback | ASIL-D / SEC P0 *(illustrative)* / P0 | `REQ-PT-SEC-002`; `ECU-SY-SEC` | `ITP-FCU-001`, `UTP-FCU-001` | `UC-FCU-01`, `UC-FCU-03` |
| `REQ-PT-FCU-SAF-005` | `SWE.4` | Vent actuation shall be enabled only when the hydrogen leak-source isolation path is confirmed closed and the vent outlet direction is validated *(assumption)*; conflicting vent and isolation states shall default to valves closed and vent inhibited | Avoids feeding a downstream leak or venting into an enclosed bay | ASIL-D *(illustrative)* / P1 | `REQ-PT-FCU-SAF-001`; ISO 21448:2022 SOTIF false-negative analysis *(assumption)* | `UTP-FCU-003` | `UC-FCU-03` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FCU-SEC-001` | `SYS.2` | Host shall verify HSM-backed secure boot and reject unsigned tank-pressure maps, purge schedules, H2-sensor calibration or UN R134 type-approval datasets | UN R155 [2025/5] CSMS and UN R156 01 series SUMS integrity | SEC P0 | `REQ-PT-SEC-001`; `ECU-SY-HSM`, `ECU-SY-SEC` | `STP-FCU-004`, `ITP-FCU-004` | `UC-FCU-06` |
| `REQ-PT-FCU-SEC-002` | `SWE.2` | Hydrogen-relevant CAN FD PDUs (tank pressure, H2 concentration, crash signal, stack power limit) shall carry SecOC MAC and freshness; replayed or spoofed frames shall be rejected fail-safe with a security event and IDS mirror | Prevents spoofing a leak-free state or forging a shutdown | SEC P0 | `REQ-PT-SEC-002`; `ECU-NW-CGW`, `ECU-SY-SEC` | `STP-FCU-004`, `ITP-FCU-001` | `UC-FCU-03`, `UC-FCU-04` |
| `REQ-PT-FCU-SEC-003` | `SWE.2` | H2-sensor calibration writes (`0x2E`), purge and leak self-test routines (`0x31`), safety-event clears and stack-power limit overrides shall require `0x29` Authentication (preferred) or `0x27` SecurityAccess (legacy) with security-event logging; ISO 14229-1:2026 keeps both services distinct | Protects hydrogen containment and type-approval evidence while preserving legacy tool access | SEC P0 | ISO 14229-1:2026; `REQ-PT-SEC-003`; `ECU-SY-DCM` | `ITP-FCU-004`, `UTP-FCU-003` | `UC-FCU-06` |
| `REQ-PT-FCU-SEC-004` | `SYS.2` | FCU OTA activation shall be inhibited unless vehicle is at standstill and stack is isolated; signature or A/B rollback failure shall preserve the append-only safety-event journal and last known-good purge calibration | UN R156 01 series safe-state and anti-rollback for RXSWIN-relevant updates | SEC P1 | `REQ-PT-SEC-005`; `ECU-SY-UCM` | `STP-FCU-004` | `UC-FCU-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoCAN / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FCU-DIA-001` | `SYS.1` | **G-04 legal ownership rule:** `ECU-PT-FCU` shall be the sole owner of hydrogen leak, tank pressure, purge/stack isolation and UN R134 post-crash integrity DTCs and safe-state commands; `ZCU`, `HPC-CENTRAL` and `HPC-COCKPIT` shall not command shut-off valves, vent valves or stack isolation | `G-04` ownership firewall; discovery §6 row 14 names `ECU-PT-FCU` and `ECU-PT-HV-JB` as the evidence owners | ASIL-D / SEC P0 | [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §6 row 14; `G-04`; `ECU-PT-HV-JB` | `ATP-FCU-002`, `STP-FCU-002` | `UC-FCU-03`, `UC-FCU-04` |
| `REQ-PT-FCU-DIA-002` | `SWE.1` | `ECU-PT-FCU` shall store pending, confirmed and permanent hydrogen-system DTCs (`P1A60` H2 leak detected, `P1A61` tank pressure implausible, `P1A62` purge valve stuck, `P1A63` stack isolation fault *(all illustrative SAE J2012-family allocations)*) with freeze frames of tank pressure, H2 concentration, stack voltage and crash flag | Serviceability and UN R134 fault-response traceability | ASIL-D / QM (legislated) / P0 | [SAE J2012:202509](https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions); `ECU-SY-DEM` | `ATP-FCU-002`, `ITP-FCU-004` | `UC-FCU-03`, `UC-FCU-04` |
| `REQ-PT-FCU-DIA-003` | `SWE.1` | Local Dem safety events (`FcuH2LeakShutdown`, `FcuValveFeedbackFault`, `FcuAirStarvation`, `FcuPurgeFault`, `FcuPostCrashIntegrityLatch`, `FcuEvidenceInvalid`) shall be CRC-protected, timestamped and exposed via UDS `0x19` without substituting for type-approval crash or leak evidence | Append-only evidence chain for authority audit and fleet analysis | ASIL-D / SEC P0 | [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §6 row 14; `ECU-SY-DEM` | `ITP-FCU-004`, `UTP-FCU-003` | `UC-FCU-03`, `UC-FCU-04` |
| `REQ-PT-FCU-DIA-004` | `SWE.2` | UDS service set `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` shall be routed through `ECU-NW-CGW`; diagnostic DID `0xF6A0` H2 system status, `0xF6A1` tank pressure/temperature and H2 concentration snapshot, `0xF6A2` purge and degradation counters *(illustrative DID allocation)*; RID `0x0320` leak self-test and `0x0321` purge-valve test *(illustrative)* shall run only at standstill with stack isolated | ISO 14229-1:2026 service separation with actuator and safety interlocks | ASIL-D interface / SEC P0 | `REQ-PT-DIA-004`; `ECU-SY-DCM`, `ECU-NW-CGW` | `ITP-FCU-004`, `UTP-FCU-003` | `UC-FCU-06` |
| `REQ-PT-FCU-DIA-005` | `SYS.2` | `ECU-PT-FCU` shall publish a read-only UN R134 post-crash integrity evidence record (timestamped tank pressure, leak channels, valve feedback and isolation latch) through `ECU-NW-CGW` for type-approval and post-crash inspection, and prohibit clearing it without authenticated service | Discovery §6 row 14 fuel-system type approval and H2 sensor calibration evidence | ASIL-D / QM (legislated) / P0 | [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §6 row 14; [UN R134 Rev.1](https://unece.org/sites/default/files/2025-03/R134r1e.pdf) | `ATP-FCU-002`, `STP-FCU-002` | `UC-FCU-04` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FCU-CFG-001` | `DOM` / `SYS.1` | `ECU-PT-FCU` shall be instantiated only in FCEV variants with compressed-H2 storage and PEM stack; `VAR-CEV-001` shall exclude FCU hardware and SWCs, while `VAR-PSUV-001` and `VAR-CVAN-001` FCEV derivatives activate the full 5-SWC set | Variant topology follows [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and forward-looking maturity label | QM / SEC P0 | `REQ-PT-CFG-001`; [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §7.3 | `ATP-FCU-001`, `STP-FCU-003` | `UC-FCU-01` |
| `REQ-PT-FCU-CFG-002` | `SYS.2` | Signed type-approval dataset shall bind storage pressure class *(700 bar assumption)*, number and location of H2 concentration sensors, leak warning/shutdown thresholds, purge schedule, stack voltage/current envelope and UN R134 crash-integration variant at secure boot | Prevents cross-variant or cross-market hydrogen safety drift | ASIL-D / SEC P0 | `REQ-PT-FCU-SEC-001`; `ECU-SY-HSM`; [ISO 14687:2019](https://www.iso.org/standard/70398.html) fuel-grade assumption *(assumption)* | `STP-FCU-004`, `ITP-FCU-004` | `UC-FCU-06` |
| `REQ-PT-FCU-CFG-003` | `SWE.2` | Variant mismatch between `ECU-PT-FCU` signed dataset and `ECU-PT-HV-JB` contactor configuration, `ECU-EN-DCDC` power class or `ECU-PT-BMS` HV limits shall inhibit stack activation and log `FcuVariantMismatch` | Single consistent homologation envelope across the FCEV energy chain | ASIL-D / QM / P0 | `REQ-PT-HV-JB-CFG-001`; `ECU-PT-HV-JB`, `ECU-EN-DCDC` | `STP-FCU-003`, `ITP-FCU-002` | `UC-FCU-01` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FCU-IF-001` | `SWE.2` | Hydrogen PDUs `Fcu_H2Concentration_ppm`, `Fcu_TankPressure_bar`, `Fcu_TankTemp_degC`, `Fcu_LinePressure_bar`, `Fcu_CrashFlag`, `Fcu_StackLimit_kW` and `Fcu_VentEnable` shall use IEC 60559 little-endian encoding on PT-CAN FD with AUTOSAR E2E Profile 4 for > 8-byte extended PDUs or Profile 11 for <= 8-byte PDUs plus SecOC MAC/freshness | AUTOSAR profile-by-payload rule and hydrogen-evidence authenticity | ASIL-D / SEC P0 | `G-13`; `REQ-PT-IF-005`; [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) | `ITP-FCU-001`, `ITP-FCU-003` | `UC-FCU-01`, `UC-FCU-04` |
| `REQ-PT-FCU-IF-002` | `SWE.2` | `Fcu_StackPowerLimit_kW` and `Fcu_FaultState` shall be issued with E2E to `ECU-EN-DCDC`, `ECU-PT-VCU` and `ECU-PT-BMS`; `Fcu_ContactorOpenReq` and `Fcu_H2ShutoffCloseReq` shall be issued to `ECU-PT-HV-JB` with dual-inverted enable words and direct discrete feedback | Deterministic hybrid power split and independent containment path | ASIL-D / ASIL-B *(illustrative)* / P0 | `REQ-PT-VCU-IF-001`; `ECU-PT-HV-JB`, `ECU-EN-DCDC` | `STP-FCU-001`, `ITP-FCU-003` | `UC-FCU-03`, `UC-FCU-05` |
| `REQ-PT-FCU-IF-003` | `SYS.2` | Hydrogen concentration sensors and tank pressure sensors shall be acquired on isolated analogue or PSI5 channels with independent ASIL-D supply and hardware comparator interrupt; no SOME/IP service shall carry leak, shut-off, vent or stack-isolation signals | `G-11` / `G-15`: Ethernet supervisory only, never in hydrogen safety or powertrain closed loop | ASIL-D / P0 | `G-01`, `G-11`, `G-15`; `REQ-PT-IF-006` | `STP-FCU-001`, `STP-FCU-004` | `UC-FCU-03` |
| `REQ-PT-FCU-IF-004` | `SWE.2` | Diagnostic reads and authenticated writes shall traverse `ECU-NW-CGW` over DoCAN/DoIP with UDS `0x27` / `0x29` separation; `HPC-COCKPIT` receives display-only warning text and `FC_UNAVAILABLE` state through `ECU-PT-VCU` and has no FCU write path | Legal and safety diagnostic boundary separated from HMI | ASIL-D / SEC P0 | `REQ-PT-DIA-004`; `ECU-NW-CGW`, `ECU-PT-VCU` | `STP-FCU-002`, `ITP-FCU-004` | `UC-FCU-03`, `UC-FCU-06` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FCU-ENV-001` | `HWE` | `ECU-PT-FCU` hardware shall satisfy UN R10 EMC, ISO 16750-1:2023 / ISO 16750-2:2023 electrical loads and sealed-enclosure ingress protection appropriate to hydrogen-bay installation *(standard scope; levels per OEM)* | Underhood EMI, load-dump and H2-bay contamination environment | ASIL-D / QM / P0 | `REQ-PT-ENV-002`, `REQ-PT-ENV-003`; [UN R10](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) | `STP-FCU-003`, `ATP-FCU-003` | `UC-FCU-01`, `UC-FCU-03` |
| `REQ-PT-FCU-ENV-002` | `HWE` | During `PWR-LV-CRITICAL` cold-crank dip and supply undervoltage below 6 V *(illustrative)*, shut-off valves shall default spring-closed, stack contactor open request shall be held, and the safety-event journal shall be preserved in NvM with CRC verification on restore | Containment must not depend on LV supply availability | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-005`; `ECU-EN-EFUSE`, `ECU-EN-PWR` | `STP-FCU-003`, `ITP-FCU-004` | `UC-FCU-03`, `UC-FCU-04` |
| `REQ-PT-FCU-ENV-003` | `HWE` | Hardware shall meet -40..+85 deg C board ambient class *(illustrative)* and HV-LV galvanic isolation per ISO 6469-3:2021 and UN R100 Rev.3 (>= 100 ohm/V DC, >= 500 ohm/V AC), with hydrogen-sensor drift compensation over calibrated service interval *(assumption)* | Lifetime sensor accuracy and HV shock protection in a hydrogen powertrain | ASIL-D / QM / P0 | `REQ-PT-ENV-001`, `REQ-PT-ENV-006`; [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) | `STP-FCU-003`, `ATP-FCU-003` | `UC-FCU-02`, `UC-FCU-06` |
| `REQ-PT-FCU-ENV-004` | `HWE` | FCU standby quiescent contribution shall remain within the vehicle parked-energy budget *(assumption, cf. G-14)* with <= 10 W typical active draw *(assumption)*, while retaining continuous hydrogen leak monitoring in parked state *(assumption pending type-approval applicability)* | Parked hydrogen leak monitoring versus 12 V battery drain trade-off | ASIL-D / QM / P1 | `REQ-PT-ENV-004`; `ECU-EN-EFUSE` | `ATP-FCU-003`, `STP-FCU-003` | `UC-FCU-03`, `UC-FCU-04` |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1, ISO 26262 work products). Every development artefact carries `**Status**: Approved` before its paired test plan executes; every `**Implements**:` directive names requirement or design IDs from the immediately preceding development level. Local toolchain references (`spec-kit-v-model` v0.7.2) are plain-code notes only.

| Level | Development ID and artefact | Statement / design constraint | Paired test ID | `**Implements**:` target | Gate |
|---|---|---|---|---|---|
| `DOM` | `DOM-PT-FCU-001` Domain intent | Single approval-bound hydrogen safety and PEM stack control authority on `EDGE-LOCAL` `ECU-PT-FCU`; UN R134 leak, over-pressure, purge and post-crash integrity chain; `G-04` ownership firewall | `ATP-FCU-001`, `ATP-FCU-002` | `REQ-PT-FCU-FUN-001`, `REQ-PT-FCU-FUN-003`, `REQ-PT-FCU-DIA-001`, `REQ-PT-FCU-CFG-001` | **Status**: Approved |
| `SYS.1` | `SYS1-PT-FCU-001` Stakeholder + safety goal | `SG-PT-FCU-001`: no uncontrolled hydrogen release, stack over-pressure or uncommanded stack energisation on single fault; safe state valves closed, stack isolated, safe-direction vent | `ATP-FCU-002`, `ATP-FCU-003` | `DOM-PT-FCU-001` | **Status**: Approved |
| `HAZ` | `HAZ-PT-FCU-001` HARA / hazard analysis | Hydrogen leak ignition, tank/line over-pressure rupture, air starvation carbon corrosion, post-crash latent H2 release, spoofed leak-free state, unintended vent into enclosed bay; ASIL-D *(illustrative pending OEM HARA)* on containment, ASIL-B *(illustrative)* on stack control; ISO 21448:2022 SOTIF false-negative sensor drift *(assumption)* | `ATP-FCU-002`, `ATP-FCU-003` | `SYS1-PT-FCU-001` | **Status**: Approved |
| `SYS.2` | `SYS2-PT-FCU-001` TSR + allocation | Allocate `SWC-PT-FCU-H2SENS/STACK/PWR/SAFE/DIA` to isolated `EDGE-LOCAL` host; hardware leak interrupt, dual-inverted valve commands, E2E/SecOC PDUs, crash latch, `0x27`/`0x29` gate, `G-04` firewall | `STP-FCU-001`, `STP-FCU-002`, `STP-FCU-004` | `SYS1-PT-FCU-001`, `REQ-PT-FCU-SAF-002`, `REQ-PT-FCU-SAF-003` | **Status**: Approved |
| `HWE` | `HWE-PT-FCU-001` Hardware requirements | Lockstep ASIL-D MCU + HSM, isolated H2-sensor analogue/PSI5 front-end, spring-closed dual-channel valve drivers, independent safety supply and watchdog, UN R10 / ISO 16750 / ISO 6469-3 envelope | `STP-FCU-003` | `SYS2-PT-FCU-001`, `REQ-PT-FCU-ENV-001`..`004` | **Status**: Approved |
| `SWE.1` | `SWE1-PT-FCU-001` SSR | E2E/SecOC validation, pre-start leak check, stoichiometry/purge/humidification limits, stack power-limit computation, fail-safe arbitration, CRC-protected post-crash latch and Dem events | `ITP-FCU-001`, `ITP-FCU-002` | `SYS2-PT-FCU-001`, `REQ-PT-FCU-SAF-004`, `REQ-PT-FCU-FUN-006` | **Status**: Approved |
| `SWE.2` | `SWE2-PT-FCU-001` SW architecture | 5 AUTOSAR CP R24-11 SWCs on dedicated `EDGE-LOCAL` board: `SWC-PT-FCU-H2SENS`, `SWC-PT-FCU-STACK`, `SWC-PT-FCU-PWR`, `SWC-PT-FCU-SAFE`, `SWC-PT-FCU-DIA`; MPU-guarded ASIL-D safety supervisor with FFI | `ITP-FCU-003`, `ITP-FCU-004` | `SWE1-PT-FCU-001`, `REQ-PT-FCU-SEC-002` | **Status**: Approved |
| `SWE.3` | `SWE3-PT-FCU-001` Module / detailed design | `H2Sens_Acquire`, `Stack_Control`, `PowerLimit_Run`, `SafeSupervisor_Run`, `FcuDiag_Run` with bounded state machines, dual-inverted valve words and vent-interlock guard | `UTP-FCU-001`, `UTP-FCU-002` | `SWE2-PT-FCU-001`, `REQ-PT-FCU-SAF-005`, `REQ-PT-FCU-PERF-004` | **Status**: Approved |
| `SWE.4` | `SWE4-PT-FCU-001` Code-level design | Static allocation, bounded loops, dual-inverted valve command and read-back, CRC NvM atomic commit, E2E return-code check before safety use, MISRA C:2025 / CERT C | `UTP-FCU-003` | `SWE3-PT-FCU-001`, `REQ-PT-FCU-SAF-002` | **Status**: Approved |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-FCU-001`..`003` | `DOM-PT-FCU-001`, `SYS1-PT-FCU-001`, `HAZ-PT-FCU-001` | `REQ-PT-FCU-FUN-001`, `REQ-PT-FCU-FUN-003`, `REQ-PT-FCU-FUN-004`, `REQ-PT-FCU-SAF-001` | `**Status**: Approved` on `SYS.1` | UN R134 leak, over-pressure and post-crash test sequences prove valve closure, stack isolation and evidence latch; purge/humidification maps sustain stack operating envelope; frozen tank pressure and HV isolation maintain UN R100 compliance |
| System | `STP-FCU-001`..`004` | `SYS2-PT-FCU-001`, `HWE-PT-FCU-001` | `SYS2-PT-FCU-001`, `HWE-PT-FCU-001`, `REQ-PT-FCU-PERF-002`, `REQ-PT-FCU-IF-003`, `REQ-PT-FCU-SAF-003` | `**Status**: Approved` on `HWE` | FTTI below 50 ms *(illustrative)* on injected leak and crash; LV undervoltage defaults valves spring-closed; no SOME/IP on H2 safety; secure boot rejects unsigned dataset; no auto-restart after crash latch |
| Integration | `ITP-FCU-001`..`004` | `SWE1-PT-FCU-001`, `SWE2-PT-FCU-001` | `SWE1-PT-FCU-001`, `SWE2-PT-FCU-001`, `REQ-PT-FCU-DIA-004`, `REQ-PT-FCU-SEC-003` | `**Status**: Approved` on `SWE.2` | E2E P4/P11 and SecOC replay faults drive fail-safe; `ECU-PT-HV-JB`, `ECU-EN-DCDC` and `ECU-PT-VCU` limit arbitration converges; `0x29`/`0x27` separation, DID `0xF6A0`..`0xF6A2` and RID `0x0320`/`0x0321` interlocks pass |
| Unit | `UTP-FCU-001`..`003` | `SWE3-PT-FCU-001`, `SWE4-PT-FCU-001` | `SWE3-PT-FCU-001`, `SWE4-PT-FCU-001`, `REQ-PT-FCU-SAF-002`, `REQ-PT-FCU-SAF-005` | `**Status**: Approved` on `SWE.3` | MISRA/CERT clean; inverted-valve mismatch, vent-interlock conflict or NvM CRC fault commands safe state; 100 percent branch coverage on ASIL-D containment guards *(illustrative target)* |

```mermaid
flowchart LR
    DOM["DOM PT FCU 001"] --> S1["SYS1 PT FCU 001"]
    S1 --> HAZ["HAZ PT FCU 001"]
    HAZ --> S2["SYS2 PT FCU 001"]
    S2 --> HWE["HWE PT FCU 001"]
    S2 --> W1["SWE1 PT FCU 001"]
    W1 --> W2["SWE2 PT FCU 001"]
    W2 --> W3["SWE3 PT FCU 001"]
    W3 --> W4["SWE4 PT FCU 001"]
    ATP["ATP FCU 001 to 003"] -. verifies .-> S1
    STP["STP FCU 001 to 004"] -. verifies .-> S2
    STP -. verifies .-> HWE
    ITP["ITP FCU 001 to 004"] -. verifies .-> W2
    UTP["UTP FCU 001 to 003"] -. verifies .-> W4
```

### 4.2 SWE.4 MISRA C:2025 / CERT C excerpt — dual-inverted shut-off valve command and vent interlock

Illustrative production-shaped excerpt for `SWC-PT-FCU-SAFE`; symbol names are generic, and all calibration constants are *(illustrative)* or *(assumption)* pending OEM HARA and UN R134 type-approval calibration.

```c
/* MISRA C:2025 / CERT C oriented: static allocation, no dynamic memory, bounded loops */
#include <stdint.h>
#include <stdbool.h>

#define FCU_VALVE_ENABLE_WORD   0x5AA5U /* dual-inverted valve command, illustrative */
#define FCU_MAX_CONCENTRATION   4000U   /* ppm illustrative shutdown threshold, assumption */
#define FCU_VALVE_CLOSED        0U
#define FCU_VENT_ALLOWED        1U

typedef enum {
    FCU_SAFE_ACTIVE = 0U,
    FCU_SAFE_ISOLATE = 1U,
    FCU_SAFE_POST_CRASH = 2U,
    FCU_SAFE_WITHHELD = 3U
} FcuSafeStateType;

typedef struct {
    uint16_t enable_word;
    uint16_t enable_inverse;
    uint8_t  shutoff_valve;   /* 0 = spring-closed, 1 = commanded open, illustrative */
    uint8_t  vent_enable;
    uint8_t  contactor_open_req;
} FcuSafeCommandType;

static FcuSafeCommandType cmd_active;
static FcuSafeCommandType cmd_shadow;

static bool FcuSafe_CmdValid(const FcuSafeCommandType *cmd)
{
    return ((cmd->enable_word == FCU_VALVE_ENABLE_WORD) &&
            (cmd->enable_inverse == (uint16_t)(~FCU_VALVE_ENABLE_WORD)) &&
            (cmd->shutoff_valve <= 1U) &&
            (cmd->vent_enable <= FCU_VENT_ALLOWED) &&
            (cmd->contactor_open_req <= 1U));
}

/* Implements SWE3-PT-FCU-001 / REQ-PT-FCU-SAF-002 / REQ-PT-FCU-SAF-005 */
static void FcuSafe_CommandIsolate(bool isolation_feedback_closed,
                                   bool vent_outlet_valid)
{
    cmd_shadow = cmd_active;
    cmd_shadow.shutoff_valve = FCU_VALVE_CLOSED;
    cmd_shadow.contactor_open_req = 1U;
    /* Vent only after isolation feedback and outlet direction are both valid */
    cmd_shadow.vent_enable = ((isolation_feedback_closed && vent_outlet_valid)
                             ? FCU_VENT_ALLOWED : 0U);
    cmd_shadow.enable_word = FCU_VALVE_ENABLE_WORD;
    cmd_shadow.enable_inverse = (uint16_t)(~FCU_VALVE_ENABLE_WORD);
    if (FcuSafe_CmdValid(&cmd_shadow)) {
        cmd_active = cmd_shadow; /* bounded struct copy, atomic commit */
    } else {
        /* Fail-safe fallback: discrete spring-close path, no vent command */
        cmd_active.shutoff_valve = FCU_VALVE_CLOSED;
        cmd_active.vent_enable = 0U;
        cmd_active.contactor_open_req = 1U;
        cmd_active.enable_word = 0U;
        cmd_active.enable_inverse = 0U;
    }
}

/* Implements REQ-PT-FCU-FUN-003, REQ-PT-FCU-SAF-001: never trusts a failed sensor */
static FcuSafeStateType FcuSafe_Arbitrate(bool h2_sensor_valid,
                                          uint16_t h2_concentration_ppm,
                                          bool crash_latched,
                                          bool valve_feedback_ok)
{
    FcuSafeStateType state = FCU_SAFE_WITHHELD;
    if (crash_latched) {
        state = FCU_SAFE_POST_CRASH;
    } else if (!h2_sensor_valid || !valve_feedback_ok) {
        state = FCU_SAFE_ISOLATE; /* fail-safe on ambiguity */
    } else if (h2_concentration_ppm >= FCU_MAX_CONCENTRATION) {
        state = FCU_SAFE_ISOLATE;
    } else {
        state = FCU_SAFE_ACTIVE;
    }
    if (state != FCU_SAFE_ACTIVE) {
        FcuSafe_CommandIsolate(valve_feedback_ok, false);
    }
    return state;
}
```

---

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    TANK["Compressed H2 storage tank pressure and temperature sensors"] -->|"isolated analogue and PSI5"| FCU["ECU PT FCU EDGE LOCAL ASIL D"]
    LEAK["Cabin and stack bay H2 concentration sensors"] -->|"isolated analogue and HW comparator"| FCU
    CRASH["ECU CH CRASH PSI5 and CAN FD"] -->|"E2E SecOC crash PDU"| FCU
    FCU -->|"dual inverted H2 shutoff and vent commands with feedback"| VALVES["H2 shutoff and safe vent valve manifold"]
    FCU -->|"stack contactor open request E2E"| HVJB["ECU PT HV JB contactors and HVIL"]
    FCU -->|"air compressor humidifier backpressure and anode purge"| STACK["PEM fuel cell stack and air H2 loops"]
    FCU -->|"stack power limit E2E"| DCDC["ECU EN DCDC DC DC converter"]
    FCU -->|"FC unavailable and stack limit E2E"| VCU["ECU PT VCU torque and energy arbitration"]
    BMS["ECU PT BMS RESS limits and isolation"] -->|"CAN FD E2E"| FCU
    TMS["ECU PT TMS coolant and thermal state"] -->|"CAN FD E2E"| FCU
    VCU -->|"display only warning text and state"| HMI["HPC COCKPIT display only"]
    TESTER["Authorised tester and OTA backend"] -->|"UDS 0x29 or 0x27 write gate"| CGW["ECU NW CGW DoCAN and DoIP"]
    CGW -->|"signed calibration and RXSWIN"| FCU
    HPC["HPC CENTRAL advisory energy mirror only"] -. read only .-> VCU
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer on ECU PT FCU"]
        S1["SWC PT FCU H2SENS ASIL D"]
        S2["SWC PT FCU STACK ASIL B"]
        S3["SWC PT FCU PWR ASIL B"]
        S4["SWC PT FCU SAFE ASIL D"]
        S5["SWC PT FCU DIA QM and SEC"]
    end
    subgraph RTE["RTE and VFB with E2E Transformer"]
        E2E["E2E P4 and P11"]
        SECOC["SecOC MAC and freshness"]
    end
    subgraph BSW["Basic Software"]
        COM["CAN FD COM and PduR"]
        DEM["Dem and DCM and FiM"]
        NVM["NvM CRC dual inverted journal"]
        WDGM["WdgM alive and logical"]
        ADC["Isolated ADC and PSI5 driver"]
    end
    subgraph HW["ECU PT FCU Hardware"]
        HSM["HSM secure boot and signature"]
        HWINT["Hardware H2 leak comparator"]
        DRV["Dual channel valve drivers"]
        SBC["Independent safety SBC and watchdog"]
    end
    S1 --> ADC --> HWINT
    HWINT -->|"direct interrupt"| S4
    S1 --> E2E --> COM
    COM --> SECOC
    S1 --> S4
    S2 --> S4
    S3 --> S4
    S3 --> COM
    S4 --> DRV
    S4 --> NVM
    S4 --> WDGM
    S5 --> DEM --> COM
    HSM --> SECOC
    HSM --> S5
    SBC --> WDGM
    SBC --> DRV
```

```mermaid
flowchart LR
    subgraph REDUNDANCY["Hydrogen containment and power redundancy topology"]
        P1["Primary H2 concentration and tank pressure channels"]
        P2["Secondary independent HW comparator leak interrupt"]
        C1["Crash PDU from ECU CH CRASH"]
        V1["E2E and SecOC verification gate"]
        V2["Independent ASIL D safety supervisor"]
        ACT["Dual inverted shutoff valve and contactor open path"]
        EV["Vent interlock isolation feedback check"]
        SUP["Independent safety SBC supply monitor"]
        FB["Fail safe spring close stack isolate no vent"]
    end
    P1 --> V1
    P2 --> V2
    C1 --> V1
    V1 --> V2
    V2 --> ACT
    ACT --> EV
    SUP -->|"undervoltage or reset"| FB
    V1 -->|"MAC or counter fail"| FB
    V2 -->|"sensor disagreement"| FB
    EV -->|"isolation feedback missing"| FB
    FB --> ACT
```

```mermaid
stateDiagram-v2
    [*] --> BOOT_VERIFY
    BOOT_VERIFY --> PRESTART_CHECK : signed_dataset_and_hsm_ok
    BOOT_VERIFY --> FAIL_SAFE : boot_or_signature_fail
    PRESTART_CHECK --> STACK_READY : leak_pressure_and_valves_ok
    PRESTART_CHECK --> FAIL_SAFE : leak_or_valve_fault
    STACK_READY --> STACK_ACTIVE : stack_power_authorised
    STACK_ACTIVE --> POWER_DERATE : limit_or_thermal_constraint
    POWER_DERATE --> STACK_ACTIVE : limit_restored
    STACK_ACTIVE --> FAIL_SAFE : leak_or_starvation_or_supervision_loss
    POWER_DERATE --> FAIL_SAFE : pressure_or_valve_fault
    STACK_ACTIVE --> POST_CRASH_LATCH : crash_signal_received
    POST_CRASH_LATCH --> FAIL_SAFE : isolation_and_evidence_latched
    FAIL_SAFE --> PRESTART_CHECK : authenticated_clear_and_leak_free
    FAIL_SAFE --> [*]
```

**Trace:** `REQ-PT-FCU-SAF-001`..`005`, `REQ-PT-FCU-DIA-001`..`005`, `REQ-PT-FCU-IF-001`..`004`, `UC-FCU-01`..`06`.

---

## 6. Per-SWC Design (5 SWCs)

### 6.1 `SWC-PT-FCU-H2SENS` — Hydrogen Leak, Storage Pressure and Fuel-Quality Plausibility Acquisition

**ASIL:** ASIL-D *(illustrative)* for containment-relevant channels · **Partition:** AUTOSAR CP R24-11 ASIL-D partition on `ECU-PT-FCU` · **Function:** acquire isolated H2 concentration, tank pressure/temperature, fuel-line pressure and stack voltage/current evidence, validate E2E/SecOC and plausibility, and publish a verified hydrogen system state plus hardware-comparator leak event.

#### Block architecture

```mermaid
flowchart LR
    ANALOG["Isolated H2 concentration and tank pressure channels"] --> ADC["Isolated ADC and PSI5 decoding"]
    HWINT["Independent HW leak comparator"] --> ARB["ASIL D evidence arbiter"]
    ADC --> E2E["E2E CRC counter and timeout check"]
    PDU["CAN FD tank crash and stack PDUs"] --> E2E
    E2E --> SEC["SecOC MAC and freshness check"]
    SEC --> DECODE["Little endian signal decoding"]
    DECODE --> PLAUS["Range slope tank pressure temperature and drift plausibility"]
    PLAUS --> ARB
    ARB --> PUB["Verified hydrogen state to SAFE STACK PWR DIA"]
    E2E -->|"fail"| FAULT["FcuEvidenceInvalid Dem event"]
    SEC -->|"replay"| FAULT
    PLAUS -->|"conflict"| FAULT
    HWINT -->|"over limit"| LEAK["Direct FcuH2LeakShutdown interrupt to SAFE"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["H2Sens_Acquire 10 ms"] --> HW["HW comparator leak above limit"]
    HW -->|"yes"| ISOLATE["Assert direct leak interrupt to SAFE"]
    HW -->|"no"| E2E["E2E CRC and counter valid"]
    E2E -->|"no"| HOLD["Mark channel invalid and request fail safe"]
    E2E -->|"yes"| MAC["SecOC MAC and freshness valid"]
    MAC -->|"no"| HOLD
    MAC -->|"yes"| RANGE["H2 ppm tank bar line bar temp degC in calibrated range"]
    RANGE -->|"no"| HOLD
    RANGE -->|"yes"| SLOPE["Cross channel plausibility and sensor drift OK"]
    SLOPE -->|"no"| HOLD
    SLOPE -->|"yes"| PUB["Publish verified hydrogen state with timestamp"]
    ISOLATE --> DEM["Log FcuH2LeakShutdown and notify DIA"]
    HOLD --> DEM2["Log FcuEvidenceInvalid and notify SAFE"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SENS as "H2 and tank pressure sensors"
    participant HW as "Independent HW leak comparator"
    participant RTE as "RTE E2E and SecOC"
    participant H2 as "SWC PT FCU H2SENS"
    participant SAFE as "SWC PT FCU SAFE"
    participant DIA as "SWC PT FCU DIA"
    SENS->>H2: "Isolated H2 ppm and tank bar values"
    HW->>SAFE: "Direct hardware leak interrupt"
    RTE->>H2: "Crash and stack PDUs with E2E P4 and SecOC"
    alt Leak or plausibility or MAC fail
        H2->>SAFE: "HydrogenState Invalid with channel ID"
        H2->>DIA: "FcuEvidenceInvalid or FcuH2LeakShutdown event"
    else Evidence valid
        H2->>SAFE: "Verified HydrogenState with timestamp"
        SAFE-->>H2: "SupervisionAck and containment state"
    end
```

#### State / timing view (10 ms acquisition cage)

```mermaid
stateDiagram-v2
    [*] --> WAIT_SAMPLE
    WAIT_SAMPLE --> CHECK_HW : sample_received
    CHECK_HW --> LEAK_TRIP : comparator_over_limit
    CHECK_HW --> CHECK_E2E : comparator_below_limit
    CHECK_E2E --> CHECK_MAC : e2e_ok
    CHECK_E2E --> INVALID : e2e_fail
    CHECK_MAC --> CHECK_PLAUS : mac_fresh_ok
    CHECK_MAC --> INVALID : mac_replay
    CHECK_PLAUS --> VALID : plausibility_ok
    CHECK_PLAUS --> INVALID : plausibility_fail
    VALID --> WAIT_SAMPLE : state_published
    INVALID --> WAIT_SAMPLE : fail_safe_requested
    LEAK_TRIP --> WAIT_SAMPLE : direct_interrupt_issued
```

| Aspect | Specification |
|---|---|
| Inputs | `H2Concentration_ch1..chN_ppm`, `TankPressure_bar`, `TankTemp_degC`, `LinePressure_bar`, `Fcu_CrashFlag`, `Fcu_StackVoltage_V`, `E2E_Status`, `SecOC_Status`, `HW_LeakInterrupt`, `SupplyVoltage_V` |
| Outputs | `FcuHydrogenState`, `FcuHydrogenValid`, `FcuH2LeakShutdown` direct interrupt, `FcuEvidenceInvalid`, source channel diagnostic record |
| Scheduling | 10 ms periodic *(illustrative)* + asynchronous hardware comparator interrupt *(illustrative)*; WCET 1.2 ms *(assumption)*; timeout 3 missed frames / 30 ms *(illustrative)* |
| Calibration | H2 warning and shutdown ppm thresholds *(assumption pending UN R134 type-approval calibration)*, `TankPressureMax_bar` *(assumption)*, `H2MaxSlope_ppmPerS` and sensor-drift drift-window *(all illustrative)*; ISO 14687:2019 fuel grade assumed at refuelling boundary *(assumption)* |
| Failure modes | H2 sensor poisoning/drift, tank pressure transducer stuck-at, SecOC replay, cross-channel disagreement, HV-LV isolation degradation, off-spec dispensed hydrogen |
| DTC / UDS | `P1A60` H2 leak, `P1A61` tank pressure implausible *(illustrative)*; local Dem `FcuEvidenceInvalid`; DID `0xF6A1` snapshot *(illustrative)* |

### 6.2 `SWC-PT-FCU-STACK` — PEM Stack Air, Humidification, Anode Recirculation and Purge Control

**ASIL:** ASIL-B *(illustrative)* with ASIL-D safe-state interface to `SWC-PT-FCU-SAFE` · **Partition:** AUTOSAR CP R24-11 ASIL-B partition on `ECU-PT-FCU` · **Function:** regulate cathode air flow and back-pressure, humidifier water balance, anode hydrogen recirculation and scheduled/conditional purge to maintain stoichiometry and membrane hydration.

#### Block architecture

```mermaid
flowchart LR
    LIMIT["Stack current limit from PWR"] --> STOICH["Cathode and anode stoichiometry targets"]
    H2STATE["Verified hydrogen state from H2SENS"] --> STOICH
    THERM["Coolant and humidifier state from TMS"] --> HUM["Humidification and thermal feedforward"]
    STOICH --> AIR["Air compressor and backpressure controller"]
    STOICH --> RECIRC["Anode recirculation blower controller"]
    STOICH --> PURGE["Anode purge valve scheduler"]
    HUM --> AIR
    AIR --> ACT["Local actuator drivers with feedback readback"]
    RECIRC --> ACT
    PURGE --> ACT
    ACT --> MON["Stack voltage cell spread and purge burden monitor"]
    MON -->|"starvation or flooding or stuck valve"| SAFE["ASIL D safe state request to SAFE"]
    ACT --> DIAG["Purge counter and degradation journal to DIA"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["Stack_Control 20 ms"] --> VALID["HydrogenState valid and actuator feedback OK"]
    VALID -->|"no"| SAFE["Request ASIL D isolation and log FcuPurgeFault"]
    VALID -->|"yes"| STARV["Cathode air starvation or cell voltage spread above limit"]
    STARV -->|"yes"| DERATE["Request stack power derate to PWR"]
    STARV -->|"no"| FLOOD["Anode flooding or pressure drop indicator active"]
    FLOOD -->|"yes"| PURGE["Open purge valve within bounded duty and duration"]
    FLOOD -->|"no"| NOM["Run scheduled stoichiometry and humidification map"]
    PURGE --> CHECK["Purge valve feedback matches command"]
    NOM --> CHECK
    CHECK -->|"mismatch"| SAFE
    CHECK -->|"match"| JOURNAL["Update purge counter and stack degradation estimate"]
    DERATE --> JOURNAL
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant PWR as "SWC PT FCU PWR"
    participant STK as "SWC PT FCU STACK"
    participant ACT as "Air purge and humidifier actuators"
    participant H2 as "SWC PT FCU H2SENS"
    participant SAFE as "SWC PT FCU SAFE"
    participant DIA as "SWC PT FCU DIA"
    PWR->>STK: "Stack current demand and cell voltage spread"
    H2->>STK: "Verified HydrogenState and tank pressure"
    STK->>ACT: "Air stoichiometry backpressure recirculation and purge command"
    ACT-->>STK: "Valve and blower feedback with timestamp"
    alt Feedback mismatch or starvation
        STK->>SAFE: "StackIsolationReq and FcuAirStarvation"
        STK->>PWR: "StackPowerLimit zero"
        STK->>DIA: "FcuPurgeFault or FcuAirStarvation event"
    else Operating point stable
        STK->>PWR: "Confirmed stack operating envelope"
        STK->>DIA: "Purge duty and humidification counter update"
    end
```

#### State / timing view (20 ms control cage)

```mermaid
stateDiagram-v2
    [*] --> STACK_IDLE
    STACK_IDLE --> PURGE_PRE : startup_requested
    PURGE_PRE --> HUMIDIFY : anode_and_cathode_purge_done
    HUMIDIFY --> NOMINAL : membrane_hydration_ready
    NOMINAL --> PURGE_ACTIVE : flooding_or_scheduled_purge
    NOMINAL --> DERATE : air_starvation_or_cell_spread
    PURGE_ACTIVE --> NOMINAL : purge_feedback_verified
    DERATE --> NOMINAL : envelope_restored
    NOMINAL --> FAULT_REQUEST : valve_feedback_mismatch
    DERATE --> FAULT_REQUEST : starvation_persistent
    PURGE_ACTIVE --> FAULT_REQUEST : purge_valve_stuck
    FAULT_REQUEST --> STACK_IDLE : safety_isolation_confirmed
```

| Aspect | Specification |
|---|---|
| Inputs | `StackCurrent_A`, `CellVoltageSpread_mV`, `AnodePressure_bar`, `CathodeAirFlow_gps`, `HumidifierRH_pct`, `CoolantTemp_degC`, `FcuHydrogenState`, actuator feedback words |
| Outputs | Air compressor and back-pressure commands, humidifier valve command, recirculation blower command, purge valve command, `StackIsolationReq`, purge/degradation counters |
| Scheduling | 20 ms periodic *(illustrative)*; WCET 2.0 ms *(assumption)*; purge duty bounded to calibrated duration and interval *(assumption)* |
| Calibration | Stoichiometry targets, humidifier set-points, purge trigger thresholds, max purge duty, cell-voltage spread limit *(all illustrative or assumption pending stack supplier sign-off)* |
| Failure modes | Air compressor stall, humidifier dry-out, anode flooding, membrane dehydration, purge valve stuck-open/stuck-closed, recirculation blower loss |
| DTC / UDS | `P1A62` purge valve stuck, `P1A64` cathode air starvation *(illustrative)*; local Dem `FcuAirStarvation`, `FcuPurgeFault`; RID `0x0321` purge-valve test at standstill *(illustrative)* |

### 6.3 `SWC-PT-FCU-PWR` — Stack Power Limit and Hybrid HV Bus Arbitration

**ASIL:** ASIL-B *(illustrative)* with ASIL-D containment override from `SWC-PT-FCU-SAFE` · **Partition:** AUTOSAR CP R24-11 ASIL-B partition on `ECU-PT-FCU` · **Function:** compute instantaneous stack current and power limits from hydrogen availability, stack health, thermal margin, `ECU-PT-BMS` RESS limits and `ECU-PT-VCU` demand, and publish E2E-protected limits to `ECU-EN-DCDC`.

#### Block architecture

```mermaid
flowchart LR
    VCU["ECU PT VCU target power E2E"] --> ARB["Hybrid power arbitrator"]
    BMS["ECU PT BMS charge and discharge limits E2E"] --> ARB
    H2["Verified hydrogen state from H2SENS"] --> CAPEST["Stack capability estimator"]
    DEG["Stack degradation and cell spread"] --> CAPEST
    THERM["ECU PT TMS coolant margin"] --> CAPEST
    CAPEST --> ARB
    ARB --> LIMIT["E2E stack power and current limit"]
    LIMIT --> DCDC["ECU EN DCDC via CAN FD"]
    LIMIT --> VCUOUT["ECU PT VCU and BMS mirror"]
    SAFEOV["ASIL D zero power override from SAFE"] --> ARB
    ARB -->|"E2E or limit conflict"| ZERO["Zero stack power limit"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["PowerLimit_Run 10 ms"] --> SAFE["SAFE containment override active"]
    SAFE -->|"yes"| ZERO["Publish zero stack power limit"]
    SAFE -->|"no"| E2E["VCU BMS and DC DC PDUs E2E and SecOC valid"]
    E2E -->|"no"| ZERO
    E2E -->|"yes"| H2OK["Hydrogen pressure and concentration nominal"]
    H2OK -->|"no"| DERATE["Apply H2 availability derate curve"]
    H2OK -->|"yes"| THERM["Coolant and cell voltage margin nominal"]
    THERM -->|"no"| DERATE
    THERM -->|"yes"| CAP["Limit to min of VCU demand BMS limit and stack capability"]
    DERATE --> CAP
    CAP --> PUB["Publish E2E stack power limit and tracking status"]
    ZERO --> PUB
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant VCU as "ECU PT VCU"
    participant BMS as "ECU PT BMS"
    participant PWR as "SWC PT FCU PWR"
    participant SAFE as "SWC PT FCU SAFE"
    participant DCDC as "ECU EN DCDC"
    VCU->>PWR: "Vehicle power demand E2E P4"
    BMS->>PWR: "RESS charge and discharge power limits E2E P4"
    SAFE->>PWR: "Containment state and override"
    alt Containment fault or E2E failure
        PWR->>DCDC: "StackPowerLimit zero E2E"
        PWR->>VCU: "FC_UNAVAILABLE battery only arbitration"
    else Limits valid
        PWR->>DCDC: "Bounded stack power limit E2E P4"
        DCDC-->>PWR: "Converter tracking feedback"
    end
```

#### State / timing view (10 ms limit cage)

```mermaid
stateDiagram-v2
    [*] --> LIMIT_ZERO
    LIMIT_ZERO --> LIMIT_ACTIVE : containment_ok_and_e2e_valid
    LIMIT_ACTIVE --> LIMIT_DERATE : h2_or_thermal_or_degradation_constraint
    LIMIT_DERATE --> LIMIT_ACTIVE : constraint_cleared
    LIMIT_ACTIVE --> LIMIT_ZERO : containment_fault_or_e2e_fail
    LIMIT_DERATE --> LIMIT_ZERO : supervisor_override
    LIMIT_ZERO --> LIMIT_ZERO : undervoltage_hold
```

| Aspect | Specification |
|---|---|
| Inputs | `FcuHydrogenState`, `StackCurrent_A`, `CellVoltageSpread_mV`, `CoolantTemp_degC`, `Vcu_PowerRequest_kW`, `BMS_DischargeLimit_kW`, `BMS_ChargeLimit_kW`, `Dcdc_TrackingStatus`, `SafeContainmentState` |
| Outputs | `Fcu_StackPowerLimit_kW`, `Fcu_StackCurrentLimit_A`, `FC_UNAVAILABLE` state, DC/DC and VCU E2E mirror |
| Scheduling | 10 ms periodic *(illustrative)*; WCET 1.0 ms *(assumption)*; limit-update reaction 20 ms *(illustrative)* |
| Calibration | Stack derate curves versus tank pressure, coolant temperature and cell-voltage spread *(all illustrative or assumption pending stack supplier calibration)* |
| Failure modes | Stale VCU/BMS limit, conflicting DC/DC tracking feedback, stack current sensor offset, unsigned derate calibration |
| DTC / UDS | `P1A65` stack power limit implausible *(illustrative)*; local Dem `FcuPowerArbitrationFault`; DID `0xF6A0` status *(illustrative)* |

### 6.4 `SWC-PT-FCU-SAFE` — ASIL-D Hydrogen Containment Supervisor and UN R134 Safe-State Arbiter

**ASIL:** ASIL-D *(illustrative pending OEM HARA)* · **Partition:** AUTOSAR CP R24-11 ASIL-D safety partition on `ECU-PT-FCU` with MPU-guarded FFI from ASIL-B stack control and QM diagnostics · **Function:** arbitrate hydrogen isolation, valve commands, vent interlock, stack contactor open request, crash latch and restart inhibit.

#### Block architecture

```mermaid
flowchart LR
    HWLEAK["Direct H2 HW comparator interrupt"] --> SAFE["ASIL D containment arbiter"]
    H2EV["FcuEvidenceInvalid and HydrogenState"] --> SAFE
    CRASH["Authenticated crash PDU"] --> SAFE
    VALVE["Shutoff valve feedback readback"] --> SAFE
    SUP["SBC supply and WdgM status"] --> SAFE
    SAFE --> DUAL["Dual inverted valve command storage"]
    DUAL --> READ["Independent readback and plausibility check"]
    READ --> DRV["Spring closed shutoff and vent drivers"]
    SAFE --> CONT["Fcu ContactorOpenReq to ECU PT HV JB"]
    SAFE --> VENT["Vent interlock isolation feedback gate"]
    VENT --> DRV
    SAFE --> LATCH["CRC NvM post crash and leak latch"]
    SAFE --> WARN["Warning state to VCU and HPC COCKPIT display"]
    READ -->|"mismatch"| FAIL["Passive safe spring close and no vent"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["SafeSupervisor_Run 10 ms and interrupt"] --> CRASH["Crash flag latched"]
    CRASH -->|"yes"| ISOLATE["Close shutoff valves open stack contactor inhibit vent"]
    CRASH -->|"no"| SUPPLY["Safety supply and WdgM OK"]
    SUPPLY -->|"no"| ISOLATE
    SUPPLY -->|"yes"| LEAK["H2 leak comparator or concentration above threshold"]
    LEAK -->|"yes"| ISOLATE
    LEAK -->|"no"| PRESS["Tank overpressure line underpressure or sensor invalid"]
    PRESS -->|"yes"| ISOLATE
    PRESS -->|"no"| FEED["Valve feedback matches dual inverted command"]
    FEED -->|"no"| ISOLATE
    FEED -->|"yes"| ACTIVE["Containment active permit stack operation"]
    ISOLATE --> VENTCHK["Isolation feedback closed and vent outlet valid"]
    VENTCHK -->|"yes"| VENTON["Enable safe direction vent and latch event"]
    VENTCHK -->|"no"| VENTOFF["Inhibit vent keep valves spring closed"]
    ISOLATE --> LATCH["Write CRC post crash or leak latch to NvM"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant HW as "Independent HW leak comparator"
    participant H2 as "SWC PT FCU H2SENS"
    participant CR as "ECU CH CRASH"
    participant SAFE as "SWC PT FCU SAFE"
    participant HVJB as "ECU PT HV JB"
    participant VAL as "H2 shutoff and vent valves"
    participant VCU as "ECU PT VCU"
    participant DIA as "SWC PT FCU DIA"
    CR->>H2: "Crash PDU E2E and SecOC"
    H2->>SAFE: "Verified HydrogenState or EvidenceInvalid"
    HW->>SAFE: "Direct hardware leak interrupt"
    alt Leak crash pressure or feedback fault
        SAFE->>VAL: "Dual inverted shutoff close and conditional vent enable"
        VAL-->>SAFE: "Valve feedback readback"
        SAFE->>HVJB: "Fcu ContactorOpenReq E2E and inverted enable"
        SAFE->>VCU: "FC_UNAVAILABLE and safe state"
        SAFE->>DIA: "Latched FcuH2LeakShutdown or FcuPostCrashIntegrityLatch"
    else All containment channels nominal
        SAFE-->>H2: "ContainmentActiveAck"
    end
```

#### State / timing view (ASIL-D containment state machine)

```mermaid
stateDiagram-v2
    [*] --> CONTAINMENT_INIT
    CONTAINMENT_INIT --> CONTAINMENT_ACTIVE : boot_ok_and_valves_closed
    CONTAINMENT_INIT --> LEAK_ISOLATE : hw_interrupt_or_boot_fault
    CONTAINMENT_ACTIVE --> LEAK_ISOLATE : h2_leak_or_pressure_fault
    CONTAINMENT_ACTIVE --> CRASH_ISOLATE : crash_pdu_received
    CONTAINMENT_ACTIVE --> LEAK_ISOLATE : supply_or_valve_feedback_fault
    LEAK_ISOLATE --> VENTING : isolation_feedback_ok_and_vent_outlet_valid
    LEAK_ISOLATE --> LATCHED : vent_inhibited
    VENTING --> LATCHED : event_journal_committed
    CRASH_ISOLATE --> LATCHED : post_crash_evidence_committed
    LATCHED --> CONTAINMENT_INIT : authenticated_clear_and_leak_free
    LATCHED --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | `HW_LeakInterrupt`, `FcuHydrogenState`, `FcuEvidenceInvalid`, `Fcu_CrashFlag`, `ValveFeedback_ch1..chN`, `SBC_Status`, `WdgM_Status`, `AuthenticatedClearReq` |
| Outputs | Dual-inverted shut-off and vent commands, `Fcu_ContactorOpenReq`, `SafeContainmentState`, `FC_UNAVAILABLE`, CRC NvM isolation and post-crash latch |
| Scheduling | 10 ms periodic plus asynchronous hardware interrupt; FTTI below 50 ms *(illustrative pending OEM HARA)*; WCET 1.5 ms *(assumption)* |
| Calibration | H2 shutdown ppm threshold, tank over/under-pressure bounds, vent-outlet validity rule, crash-latch clear policy *(all assumption pending UN R134 calibration)* |
| Failure modes | H2 sensor stuck-low, valve stuck-open, vent outlet blocked, NvM latch corruption, supply dip, spoofed crash-clear request |
| DTC / UDS | `P1A60`, `P1A63`, `P1A66` post-crash fuel isolation *(illustrative)*; local Dem `FcuH2LeakShutdown`, `FcuPostCrashIntegrityLatch`; RID `0x0320` leak self-test with `0x29` / `0x27` |

### 6.5 `SWC-PT-FCU-DIA` — UDS Diagnostics, H2 Sensor Calibration and Type-Approval Evidence Logger

**ASIL:** QM (legislated evidence) with ASIL-D / SEC P0 interface guards · **Partition:** AUTOSAR CP R24-11 QM diagnostic partition with MPU-guarded access to safety-event journal · **Function:** serve UDS `0x10`/`0x14`/`0x19`/`0x22`/`0x27`/`0x29`/`0x2E`/`0x31`/`0x3E` via `ECU-NW-CGW`, store DTCs and freeze frames, gate calibration and actuator routines behind ISO 14229-1:2026 authentication, and maintain the append-only UN R134 evidence journal.

#### Block architecture

```mermaid
flowchart LR
    CGW["ECU NW CGW DoCAN and DoIP"] --> DCM["Dcm UDS dispatcher"]
    DCM --> AUTH["0x29 Authentication preferred and 0x27 SecurityAccess legacy"]
    AUTH -->|"denied"| SECLOG["Security event log and deny response"]
    AUTH -->|"passed"| SRV["DID RID and calibration services"]
    SRV --> CAL["H2 sensor calibration and purge counter dataset"]
    SRV --> RID["Standstill leak and purge self test RID"]
    EVENTS["Safety events from SAFE H2SENS STACK PWR"] --> DEM["Dem DTC freeze frame and append only journal"]
    DEM --> RDB["0x19 read DTC and snapshot"]
    CAL --> NVM["CRC NvM signed calibration"]
    DEM --> NVM
    HSM["HSM signature and anti rollback check"] --> CAL
    HSM --> AUTH
```

#### Decision flowchart

```mermaid
flowchart TD
    START["FcuDiag_Run on UDS request"] --> SVC["Service is read only DID or 0x19"]
    SVC -->|"yes"| RDB["Return CRC checked snapshot and DTC record"]
    SVC -->|"no"| AUTH["0x29 Authentication or 0x27 SecurityAccess passed"]
    AUTH -->|"no"| DENY["Deny write log security event and mirror IDS"]
    AUTH -->|"yes"| INTERLOCK["Standstill stack isolated and signed dataset valid"]
    INTERLOCK -->|"no"| DENY
    INTERLOCK -->|"yes"| EXEC["Execute 0x2E calibration or 0x31 RID with A B slot check"]
    EXEC --> VERIFY["CRC and post routine safety self test OK"]
    VERIFY -->|"no"| ROLL["Roll back to last known good slot and preserve journal"]
    VERIFY -->|"yes"| COMMIT["Commit NvM and append audit record"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant TST as "Authorised tester and OTA backend"
    participant CGW as "ECU NW CGW"
    participant DIA as "SWC PT FCU DIA"
    participant HSM as "HSM"
    participant SAFE as "SWC PT FCU SAFE"
    TST->>CGW: "UDS 0x29 Authentication or 0x27 SecurityAccess"
    CGW->>DIA: "Authenticated diagnostic request routed"
    DIA->>HSM: "Verify certificate or seed key and dataset signature"
    alt Authentication or signature fail
        DIA->>CGW: "Negative response and security event"
    else Authentication passed
        DIA->>SAFE: "Standstill and stack isolation status request"
        SAFE-->>DIA: "StackIsolated and standstill verified"
        TST->>DIA: "0x2E H2 calibration or 0x31 RID 0x0320 leak self test"
        DIA->>SAFE: "Bounded self test request with abort on leak"
        SAFE-->>DIA: "Test result and containment state"
        DIA->>CGW: "Positive response and appended audit record"
    end
```

#### State / timing view (diagnostic session)

```mermaid
stateDiagram-v2
    [*] --> DEFAULT_SESSION
    DEFAULT_SESSION --> EXTENDED_SESSION : uds_0x10_extended
    EXTENDED_SESSION --> AUTH_PENDING : write_or_routine_request
    AUTH_PENDING --> DEFAULT_SESSION : authentication_failed
    AUTH_PENDING --> INTERLOCK_CHECK : authentication_passed
    INTERLOCK_CHECK --> DEFAULT_SESSION : standstill_or_stack_active_fail
    INTERLOCK_CHECK --> SERVICE_ACTIVE : interlocks_ok
    SERVICE_ACTIVE --> DEFAULT_SESSION : service_completed_and_committed
    SERVICE_ACTIVE --> DEFAULT_SESSION : rollback_on_verify_fail
```

| Aspect | Specification |
|---|---|
| Inputs | UDS requests via `ECU-NW-CGW`, HSM signature result, `SafeContainmentState`, standstill signal from `ECU-PT-VCU`, safety events from `SAFE`/`H2SENS`/`STACK`/`PWR` |
| Outputs | DTC and freeze-frame responses, DID `0xF6A0`..`0xF6A2` snapshots *(illustrative)*, RID `0x0320`/`0x0321` results *(illustrative)*, signed calibration activation, append-only UN R134 evidence record |
| Scheduling | Event-driven with 100 ms *(illustrative)* journal commit cage; WCET 1.5 ms *(assumption)* |
| Calibration | DID/RID allocation, DTC `P1A60`..`P1A66` mapping, H2 sensor calibration dataset schema, security-access timeout *(all illustrative pending OEM service database)* |
| Failure modes | Unauthenticated calibration write, stale crash-clear request, NvM journal full, misrouted UDS service, forged standstill signal |
| DTC / UDS | `0x27` SecurityAccess (legacy) and `0x29` Authentication (preferred) kept distinct per ISO 14229-1:2026; `0x19` read, `0x2E` write, `0x31` routine, `0x3E` tester present; append-only post-crash evidence cannot be erased by `0x14` without authority clear |

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC / local event | Condition | Detection owner | Safe state | Regulatory / UDS handling |
|---|---|---|---|---|
| `P1A60` H2 leak detected *(illustrative allocation)* | H2 concentration above calibrated shutdown threshold or HW comparator trip | **`ECU-PT-FCU` on `SWC-PT-FCU-H2SENS` / `SAFE` only** | Shut-off valves closed, stack contactor open via `ECU-PT-HV-JB`, conditional safe-direction vent, restart inhibited | UN R134 hydrogen leak safety; UDS `0x19` freeze frame, DID `0xF6A1`; `0x29` / `0x27` required for clear |
| `P1A61` Tank pressure implausible *(illustrative)* | Tank pressure outside calibrated range, stuck-at or temperature/pressure inconsistency | `SWC-PT-FCU-H2SENS` | Fuel isolation and zero stack power; no purge | UDS `0x19`; DID `0xF6A1` |
| `P1A62` Purge valve stuck *(illustrative)* | Purge valve feedback disagrees with dual-inverted command | `SWC-PT-FCU-STACK` / `SAFE` | Valves spring-closed, stack isolated, vent inhibited | UDS `0x19`; RID `0x0321` standstill purge test with `0x29` / `0x27` |
| `P1A63` Stack isolation fault *(illustrative)* | `ECU-PT-HV-JB` contactor feedback or FCU isolation command mismatch | `SWC-PT-FCU-SAFE` with `ECU-PT-HV-JB` | Open stack contactor, inhibit stack power, report `FC_UNAVAILABLE` | UDS `0x19`; DIA evidence log |
| `P1A64` Cathode air starvation *(illustrative)* | Air compressor flow or cell-voltage spread outside calibrated envelope | `SWC-PT-FCU-STACK` | Stack power derate to zero if persistent; prevent carbon corrosion | UDS `0x19`; freeze frame with stack current and air flow |
| `P1A65` Stack power limit implausible *(illustrative)* | VCU/BMS/DC/DC E2E conflict or limit disagreement | `SWC-PT-FCU-PWR` | Zero stack power limit; `ECU-PT-VCU` battery-only fallback | UDS `0x19`; DID `0xF6A0` |
| `P1A66` Post-crash fuel isolation *(illustrative)* | Authenticated crash PDU from `ECU-CH-CRASH` | **`ECU-PT-FCU` / `SAFE` with `ECU-PT-HV-JB`** | Valves closed, stack isolated, no vent if outlet unverified, latched integrity evidence | UN R134 post-crash integrity record; read-only DID / `0x19`; no automatic restart |
| `FcuEvidenceInvalid` (local Dem) | E2E/SecOC failure, stale PDU or sensor plausibility conflict for > 30 ms *(illustrative)* | `SWC-PT-FCU-H2SENS` | Fail-safe hydrogen isolation; no fabricated leak-free state | UDS `0x19`; DID `0xF6A1`; notify `ECU-SY-SEC` IDS mirror |
| `FcuValveFeedbackFault` (local Dem) | Dual-inverted command read-back mismatch or valve stuck-at | `SWC-PT-FCU-SAFE` | Passive-safe spring-close, vent inhibited, stack contactor open | UDS `0x19`; RID `0x0320` / `0x0321` standstill self-test |
| `FcuPostCrashIntegrityLatch` (local Dem) | Crash-triggered containment and timestamped evidence commit | `SWC-PT-FCU-SAFE` / `DIA` | Append-only latch; authenticated inspection clear only | Discovery §6 row 14 type-approval evidence; preserved across `0x14` |
| `FcuVariantMismatch` (local event) | Signed FCU dataset disagrees with `ECU-PT-HV-JB`, `ECU-EN-DCDC` or `ECU-PT-BMS` calibration | `SWC-PT-FCU-DIA` / `SAFE` | Inhibit stack activation; valves closed | Enforces `REQ-PT-FCU-CFG-003`, `G-04` |

---

## Reality Cross-Check

1. **Discovery anchor and why `ECU-PT-FCU` is a distinct canonical ID.** [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 14 states that D1's 20 IDs cover ICE, HEV and BEV only and that no ID covers FCEV stack air/hydrogen recirculation, purge, humidification and fault response mandated by UN R134 hydrogen-fuel safety; §6 row 14 keeps `FCEV stack pressure, hydrogen leak detection, purge and UN R134 post-crash fuel-system integrity` as an **Open** gap owned jointly by `ECU-PT-FCU` and `ECU-PT-HV-JB`, with calibration ledger items `Fuel-system type approval, H2 sensor calibration, stack degradation and purge strategy evidence`. §7.1 places the dossier in the P1 batch and §7.3 labels FCU **Forward-looking** (standard-complete or emerging, not asserted as volume passenger-car production). `REQ-PT-FCU-DIA-001` and `REQ-PT-FCU-SAF-001`..`005` enforce the containment and evidence ownership split.
2. **UN R134 Rev.1 and EU publication.** [UN R134 Rev.1](https://unece.org/sites/default/files/2025-03/R134r1e.pdf) governs safety-related performance of hydrogen-fuelled vehicles and hydrogen storage systems; [EUR-Lex Commission Regulation (EU) 2019/795](https://eur-lex.europa.eu/eli/reg/2019/795/oj/eng) publishes the UN R134 basis for EU type approval. Exact type-approval concentration thresholds, pressure-test limits, post-crash leak-rate criteria and applicable test sequences are **authority and OEM programme decisions** *(assumption)*; the H2 ppm shutdown value, FTTI, tank pressure class and valve response times in this dossier are explicitly *(illustrative)* or *(assumption)* and must not be read as quoted UN R134 clauses.
3. **ISO 14687:2019 hydrogen fuel quality boundary.** [ISO 14687:2019](https://www.iso.org/standard/70398.html) defines hydrogen fuel quality and contaminant limits for fuel-cell road vehicles. A production FCEV normally has **no onboard gas chromatograph**; the FCU cannot certify dispensed hydrogen quality directly. `SWC-PT-FCU-H2SENS` / `STACK` therefore infer off-spec fuel indirectly from stack voltage degradation, purge burden and anode-tail-gas behaviour *(assumption)*, while fuel-grade conformity remains a fuelling-station and upstream supply-chain obligation. Exact ISO 14687 grade selection and contaminant limits are *(assumption)* pending programme purchase of the standard text.
4. **ISO 14229-1:2026 diagnostic security split.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (Edition 4, June 2026) retains `0x27` SecurityAccess (symmetric seed-key) and `0x29` Authentication (PKI certificate exchange APCE or challenge-response ACR) as distinct services. `REQ-PT-FCU-SEC-003` selects `0x29` preferred with `0x27` fallback for legacy tools; hydrogen leak and post-crash evidence reads are diagnostic data, while calibration writes, DTC clears and actuator routines are gated. DID `0xF6A0`..`0xF6A2`, RID `0x0320`/`0x0321` and DTC `P1A60`..`P1A66` allocations are *(illustrative)* pending the OEM service database.
5. **AUTOSAR transport and E2E/SecOC boundary.** [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) place Signal-to-Service Translation between signal-based CP and SOME/IP AP domains; [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) defines Profile 4 and Profile 11; [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) defines PDU-level SecOC MAC and freshness. `REQ-PT-FCU-IF-003` prohibits SOME/IP for leak, shut-off, vent and stack-isolation signals; AUTOSAR baseline is R24-11 with R26-11 (published 2026-12-01) as the forward migration path.
6. **Safety, SOTIF, security and OTA baseline.** ASIL-D containment and ASIL-B stack control, 50 ms FTTI, 10/20 ms cages, WCET figures and FFI are *(illustrative)* or *(assumption)* pending OEM HARA/TARA and SEooC-FFI analysis under ISO 26262-9:2018 Clause 5.4.9 / Table 1; ISO 21448:2022 SOTIF informs false-negative H2 sensor drift and sensor degradation detection *(assumption)*. UN R155 [2025/5] and UN R156 01 series (in force 2026-06-04) govern CSMS/SUMS, signed purge and calibration datasets and RXSWIN treatment.
7. **HV and environmental boundary with `ECU-PT-HV-JB` / `ECU-PT-BMS`.** `ECU-PT-FCU` commands the stack contactor open request through `ECU-PT-HV-JB` and receives RESS limits from `ECU-PT-BMS`, but does not own main HV contactors, HVIL continuity or battery isolation-resistance monitoring (see [ecu-pt-bms.md](./ecu-pt-bms.md) and [ecu-pt-hv-jb.md](./ecu-pt-hv-jb.md)). HV-LV isolation follows [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) and [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) (>= 100 ohm/V DC, >= 500 ohm/V AC); EMC and environmental loads follow [UN R10](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) and ISO 16750-1/2:2023 *(standard scope; levels per OEM)*.
8. **Catalogue deviation and calibration ledger.** `ECU-PT-FCU` is a `DERIVED` Wave B addition absent from the 153-entry [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md); it is a dedicated `EDGE-LOCAL` FCEV controller, not a virtual partition on an existing ICE/BEV ECU, because hydrogen leak, purge and vent hardware has no alternative owner. Open calibration ledger: H2 warning and shutdown concentration thresholds, tank pressure class and pressure/temperature bounds, purge schedule and max purge duty, stoichiometry and humidifier maps, cell-voltage spread and stack derate curves, FTTI and 10/20 ms task cages, vent-outlet validity rule, post-crash evidence schema, H2 sensor drift/calibration interval, `P1A60`..`P1A66` DTC mapping, DID `0xF6A0`..`0xF6A2` and RID `0x0320`/`0x0321` allocation *(all illustrative or assumption)* require UN R134 type-approval authority, stack supplier and OEM sign-off before production release.
9. **Live web verification limitation.** Three `websearch` calls and `ctx_index` URL fallbacks for UN R134 Rev.1, EUR-Lex 2019/795 and ISO 14687:2019 returned HTTP 429 / 403 or client-rendered empty content during this session. All regulatory figures above are carried from the repository's 2026-12-26 web-verified primary-source corpus ([missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 14 / §6 row 14, [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md)) and the real primary URLs listed below. Direct clause-level re-verification of R134r1e.pdf leak thresholds, post-crash test annexes and ISO 14687:2019 grade tables remains an open calibration gap.

---

## References

All sources accessed **2026-12-26**:

1. UNECE, UN Regulation No. 134 Rev.1 — Safety-related performance of hydrogen-fuelled vehicles and hydrogen storage systems (R134r1e) — https://unece.org/sites/default/files/2025-03/R134r1e.pdf (accessed 2026-12-26)
2. EUR-Lex, Commission Regulation (EU) 2019/795 implementing UN Regulation No. 134 on safety-related performance of hydrogen-fuelled vehicles — https://eur-lex.europa.eu/eli/reg/2019/795/oj/eng (accessed 2026-12-26)
3. ISO 14687:2019 — Hydrogen fuel — Product specification — https://www.iso.org/standard/70398.html (accessed 2026-12-26)
4. ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer (`0x27` SecurityAccess and `0x29` Authentication) — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
5. SAE J2012:202509 — Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
6. ISO 26262-3:2018 — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
7. ISO 26262-4:2018 — Functional safety — Part 4: Product development at the system level — https://www.iso.org/standard/68386.html (accessed 2026-12-26)
8. ISO 26262-9:2018 — Functional safety — Part 9: ASIL-oriented and safety-oriented analyses, Clause 5.4.9 / Table 1 — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
9. ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
10. ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
11. ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety — https://www.iso.org/standard/81746.html (accessed 2026-12-26)
12. ISO 16750-1:2023 and ISO 16750-2:2023 — Environmental conditions and testing for electrical and electronic equipment — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
13. UN Regulation No. 100 Rev.3 — Electric power train vehicle safety (R0100r3e) — https://unece.org/sites/default/files/2024-01/R0100r3e.pdf (accessed 2026-12-26)
14. UN Regulation No. 10, 07 series amendment 4 (R10r6am4e) — Electromagnetic compatibility — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
15. UN Regulation No. 155 [2025/5] — Cybersecurity and Cybersecurity Management System — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng (accessed 2026-12-26)
16. UN Regulation No. 156 01 series — Software Updates and Software Update Management System (in force 2026-06-04) — https://unece.org/transport/documents/2023/03/standards/un-regulation-no-156-software-updates-and-software-update (accessed 2026-12-26)
17. AUTOSAR CP R24-11 — Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
18. AUTOSAR CP R24-11 — Explanation of Layered Software Architecture — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-26)
19. AUTOSAR FO R24-11 — E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
20. AUTOSAR CP R24-11 — Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)

