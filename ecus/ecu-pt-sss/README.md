# ECU-PT-SSS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-sss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-sss.md).

# ECU-PT-SSS — Start-Stop System ECU Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-PT-SSS` · **Canonical name:** Start-Stop System ECU · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `USER-10` — `EDGE-LOCAL` / `AURIX TC3x` / `CAN FD` / `ASIL-D` / `EDGE`
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) · **Reality ledger:** [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) gap `G-01`, `G-06`, `G-11`, `G-14`
**Governing documents:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md)
**Date / evidence access:** 2026-12-26 · **V-Model gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA, variant merge decision and calibration sign-off *(assumption)*

---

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

## 2. Use-Case Catalogue (`UC-SSS-01..06`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-SSS-01` Conditional engine auto-stop at standstill | Driver, `ECU-PT-SSS`, `ECU-PT-ECM` | Brake applied, vehicle speed below calibrated standstill *(illustrative)*, no torque demand | Crank-permit envelope valid; 12 V SOC and brake vacuum above guard | Fuel/ignition cut by `ECM`; starter relay open; stop reason latched | Abort stop if any guard invalid; remain running | `UC-PT-04`; `REQ-PT-SSS-FUN-001` |
| `UC-SSS-02` On-demand engine restart and crank supervision | Driver pedal demand, `ECU-PT-SSS`, `ECU-PT-ECM` | Torque demand, low 12 V, brake vacuum drop or defrost request during `AUTO_STOP` | Starter thermal budget available; gear/clutch safe; E2E fresh | Dual-channel starter enable asserted; `ECM` combustion confirmed within crank timeout *(illustrative)* | Crank abort, relay open, `LIMP_HOME`, torque cap | `UC-PT-04`; `REQ-PT-SSS-FUN-002` |
| `UC-SSS-03` Unintended-crank inhibition in gear or moving vehicle | `SWC-PT-SSS-CRANK-GUARD`, `ECU-PT-VCU`, `ECU-CH-ESC` | Gear engaged, speed above standstill threshold or brake released | Speed and gear signals E2E checked; dual-channel agreement | Crank enable forced false; `ECM` keeps fuel-cut as needed | Starter relay open; torque request gated by `VCU` | `UC-PT-04`; `REQ-PT-SSS-SAF-001` |
| `UC-SSS-04` Cold-crank low-voltage dip and restart deny | `ECU-EN-EFUSE`, `ECU-EN-PWR`, `ECU-PT-SSS` | `PWR-LV-CRITICAL` crank dip or jump-start | Supply monitor and PMIC active; hold-up capacitance sized | Non-safety loads shed; SSS MCU stays alive; auto-stop inhibited below crank guard | Starter relay open until supply and isolation verify | `UC-PT-11`; `REQ-PT-SSS-ENV-002` |
| `UC-SSS-05` Crank timeout, failed start and escalation | `ECU-PT-SSS`, `ECU-PT-ECM`, `ECU-PT-VCU` | Combustion not confirmed within crank timeout *(illustrative)* | Crank attempt active; starter temperature monitored | Starter de-energised on cool-down; DTC logged; `LIMP_HOME` and driver warning | No repeated crank beyond calibrated attempts; propulsion capped | `UC-PT-04`; `REQ-PT-SSS-SAF-002` |
| `UC-SSS-06` Workshop diagnostics, signed calibration and OTA rollback | Authorised tester, OTA backend | UDS `0x10 0x03` or signed A/B calibration package | Engine off, starter relay open; `0x29` Authentication or `0x27` SecurityAccess passed | Crank-timeout and voltage-guard calibration written; anti-rollback verified | Roll back to last known-good slot; crank inhibited on signature fail | `UC-PT-12`; `REQ-PT-SSS-SEC-003` |

---

## 3. Mandatory Requirement Types (8 Groups, 31 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Every row traces to canonical D1 IDs in [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) and to gap ledger `G-01`, `G-06`, `G-11`, `G-14`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SSS-FUN-001` | `SYS.2` / `SWE.1` | `ECU-PT-SSS` shall permit `AUTO_STOP` only when standstill, brake applied, gear/clutch safe, hood/door closed, supply/SOC above guard and no active ASIL-D propulsion or HV fault | Prevents stall in traffic or loss of assist systems | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-006`; `REQ-PT-FUN-007`; `ECU-PT-SSS`, `ECU-PT-ECM` | `ITP-SSS-001`, `ATP-SSS-001` | `UC-SSS-01` |
| `REQ-PT-SSS-FUN-002` | `SWE.1` | `ECU-PT-SSS` shall execute dual-channel starter activation and supervise combustion confirmation from `ECU-PT-ECM` within calibrated crank timeout *(illustrative)* | Reliable restart on driver demand is safety-relevant for braking/steering assist and egress | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-006`; `ECU-PT-ECM`, `ECU-PT-HCU` | `UTP-SSS-001`, `ITP-SSS-002` | `UC-SSS-02`, `UC-SSS-05` |
| `REQ-PT-SSS-FUN-003` | `SYS.2` | `ECU-PT-SSS` shall coordinate fuel-cut, ignition and torque-intervention handshake with `ECU-PT-ECM` and `ECU-PT-VCU`, abating stop when pedal or stability demand appears | Single torque authority remains with `VCU`/`ECM` | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-007`; `ECU-PT-VCU` | `ITP-SSS-001`, `STP-SSS-001` | `UC-SSS-01`, `UC-SSS-03` |
| `REQ-PT-SSS-FUN-004` | `SWE.1` | Where merged into `ECU-PT-ECM` or `ECU-PT-HCU`, SSS SWCs shall execute in a dedicated ASIL-B(D) FFI partition with the same crank-guarantee interface | Variant merge must not dilute safety allocation (`REQ-PT-CFG-005`) | ASIL-D / QM *(illustrative)* / P1 | `REQ-PT-SAF-007`; `REQ-PT-CFG-005` | `STP-SSS-003`, `ITP-SSS-003` | `UC-SSS-01` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SSS-PERF-001` | `SYS.2` | Crank-inhibit reaction on gear/speed/brake guard violation shall complete within 20 ms *(illustrative)* on the local hard-wired enable path, independent of CAN FD load | Unintended crank while moving must be bounded by FTTI | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-001`; `ECU-PT-SSS` | `STP-SSS-001`, `ITP-SSS-002` | `UC-SSS-03` |
| `REQ-PT-SSS-PERF-002` | `SYS.2` | Safety-related SSS runnables shall execute at 10 ms *(illustrative)* with WCET below 40 percent of period *(illustrative)* | Bounded execution under cranking EMI and supply dip | ASIL-D *(illustrative)* / P1 | `REQ-PT-PERF-006`; `ECU-PT-SSS` | `UTP-SSS-002`, `ITP-SSS-003` | `UC-SSS-02` |
| `REQ-PT-SSS-PERF-003` | `SWE.3` | Starter crank timeout shall be calibrated *(illustrative 1.5–3 s)* with a starter thermal cool-down counter preventing repeated cranks beyond calibrated attempts | Protects starter and battery while guaranteeing bounded recovery | ASIL-B *(illustrative)* / P1 | `REQ-PT-FUN-006`; `ECU-PT-SSS` | `UTP-SSS-002` | `UC-SSS-05` |
| `REQ-PT-SSS-PERF-004` | `SYS.2` | `SSS_CrankState` and `SSS_StopRequest` CAN FD PDUs shall cycle at 10 ms *(illustrative)* with 20 ms timeout *(illustrative)* before `ECM`/`VCU` assume no-start safe state | Bounded staleness of restart state across ECUs | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-002`; `ECU-PT-ECM`, `ECU-PT-VCU` | `STP-SSS-001`, `ITP-SSS-001` | `UC-SSS-02` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SSS-SAF-001` | `SYS.1` | Safety Goal `SG-PT-SSS-001`: unintended starter engagement in gear or above standstill shall be prevented; single-fault tolerance on dual-channel crank enable *(illustrative pending OEM HARA)* | ISO 26262-3 goal-derived ASIL (G-01); hazard includes unexpected engine torque and vehicle lurch | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-SSS`, `ECU-PT-VCU` | `ATP-SSS-002`, `STP-SSS-002` | `UC-SSS-03` |
| `REQ-PT-SSS-SAF-002` | `SYS.1` | Safety Goal `SG-PT-SSS-002`: valid driver restart demand shall not be lost indefinitely due to a single SSS fault; defined fallback is `LIMP_HOME` with engine running or crank abort warning *(illustrative)* | Loss of restart on demand can leave brake/vacuum and steering assist depleted | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-PT-SSS`, `ECU-PT-ECM` | `ATP-SSS-002`, `STP-SSS-002` | `UC-SSS-05` |
| `REQ-PT-SSS-SAF-003` | `SWE.1` | SSR `SSR-PT-SSS-01`: dual-channel speed, gear, brake and supply inputs shall pass E2E CRC/counter/timeout and inverse-slope plausibility before enabling crank | Detects stuck-at and corrupted guard inputs | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-003`, `REQ-PT-SAF-005`; `ECU-PT-SSS` | `UTP-SSS-001`, `ITP-SSS-001` | `UC-SSS-03` |
| `REQ-PT-SSS-SAF-004` | `SWE.3` | Starter enable shall use dual-inverted storage with independent relay read-back and WdgM alive/logical supervision in ASIL-D runnables | Detects welded relay and stuck enable word | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-006`; `ECU-PT-SSS` | `UTP-SSS-003`, `ITP-SSS-002` | `UC-SSS-02`, `UC-SSS-03` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SSS-SEC-001` | `SYS.2` | SSS shall perform HSM-backed authenticated secure boot and reject unsigned crank-guard calibration or OTA images | UN R155 CSMS and UN R156 SUMS | SEC P0 | `REQ-PT-SEC-001`; `ECU-PT-SSS` | `STP-SSS-004`, `ITP-SSS-003` | `UC-SSS-06` |
| `REQ-PT-SSS-SEC-002` | `SWE.2` | `SSS_CrankState`, `SSS_StopRequest`, `VehicleSpeed` and `GearState` CAN FD frames shall carry SecOC MAC and freshness value; replayed frames shall be fail-silent rejected | Prevents spoofed standstill/gear state causing unintended crank or start denial | SEC P0 | `REQ-PT-SEC-002`; `ECU-PT-SSS`, `ECU-PT-VCU` | `STP-SSS-004`, `ITP-SSS-003` | `UC-SSS-03` |
| `REQ-PT-SSS-SEC-003` | `SWE.2` | Calibration writes (`0x2E`) and crank-actuator test routines (`0x31`) shall require `0x29` Authentication (preferred) or `0x27` SecurityAccess, with security-event logging | ISO 14229-1:2026 retains both services as distinct mechanisms | SEC P0 | `REQ-PT-SEC-003`; `ECU-PT-SSS` | `ITP-SSS-004`, `UTP-SSS-003` | `UC-SSS-06` |
| `REQ-PT-SSS-SEC-004` | `SYS.2` | Calibration and OTA activation shall be inhibited in `CRANKING`, `READY` or `HV_PRECHARGE` *(assumption)*; failed signature or A/B activation shall roll back to last known-good slot | UN R156 safe state and anti-rollback | SEC P0 | `REQ-PT-SEC-005`; `ECU-PT-SSS` | `STP-SSS-004` | `UC-SSS-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoCAN / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SSS-DIA-001` | `SWE.1` | SSS shall support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over UDSonCAN with DoIP routing via `ECU-NW-CGW` | Workshop access to crank history and guards | QM / P1 | `REQ-PT-DIA-001`; `ECU-PT-SSS` | `ITP-SSS-004` | `UC-SSS-06` |
| `REQ-PT-SSS-DIA-002` | `SWE.1` | Expose DID `0xF190` VIN, `0xF18C` boot SW ID, `0xF4S1` stop/start inhibit reasons bitfield and `0xF4S2` starter thermal counter *(illustrative DID allocation)* | Serviceability of intermittent no-start complaints | QM / P1 | `REQ-PT-DIA-002`; `ECU-PT-SSS` | `ITP-SSS-004` | `UC-SSS-05`, `UC-SSS-06` |
| `REQ-PT-SSS-DIA-003` | `SWE.1` | RID `0x0306` starter relay functional test shall execute only with engine off, gear neutral and `0x29` Authentication or `0x27` SecurityAccess passed *(illustrative RID)* | Prevents unintended crank during workshop test | ASIL-D *(illustrative)* / P0 | `REQ-PT-DIA-003`; `ECU-PT-SSS` | `ITP-SSS-004`, `STP-SSS-002` | `UC-SSS-06` |
| `REQ-PT-SSS-DIA-004` | `SYS.2` | DTCs `P0617` starter relay circuit high, `P0618` starter relay circuit low, `P251B` engine stop/start inhibit and `U0100` lost comm with `ECM` shall store freeze frame with supply voltage, gear, speed, crank attempts and E2E counter | Field root-cause analysis of no-start and unintended-crank events | ASIL-D/QM *(illustrative)* / P1 | `REQ-PT-DIA-005`; `REQ-PT-DIA-006`; `ECU-PT-SSS` | `ITP-SSS-004` | `UC-SSS-02`, `UC-SSS-05` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SSS-CFG-001` | `DOM` / `SYS.1` | `VAR-CVAN-001` shall select 12 V conventional starter and `VAR-PSUV-001` shall select 48 V BSG crank; `VAR-CEV-001` shall disable all SSS SWCs | Variant topology follows [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-001`..`003`; `REQ-PT-CFG-005` | `ATP-SSS-001`, `STP-SSS-003` | `UC-SSS-01`, `UC-SSS-02` |
| `REQ-PT-SSS-CFG-002` | `SYS.2` | Signed configuration shall bind starter topology, crank voltage guard, crank timeout and starter thermal coefficients at secure boot; 48 V BSG power stage shall be described as low-voltage MOS, never SiC (`G-06`) | Prevents wrong crank profile and hardware-claim drift | ASIL-D *(illustrative)* / P0 | `G-06`; `REQ-PT-CFG-006` | `STP-SSS-003`, `ITP-SSS-003` | `UC-SSS-02`, `UC-SSS-06` |
| `REQ-PT-SSS-CFG-003` | `SWE.2` | When SSS is merged into `ECM` or `HCU`, variant configuration shall select the partition ID and crank-guarantee interface; dual standalone plus merged activation shall be inhibited | Enforces `REQ-PT-CFG-005` no duplicated crank authority | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-005`; `ECU-PT-ECM`, `ECU-PT-HCU` | `STP-SSS-003`, `ITP-SSS-003` | `UC-SSS-01` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SSS-IF-001` | `SWE.2` | `SSS_CrankState` on PT-CAN FD shall carry crank-request, crank-active, combustion-confirmed and abort-reason bits, little-endian, E2E Profile 11 (short) or Profile 4 (extended) with SecOC MAC | Deterministic crank state shared with `ECM`/`VCU`/`HCU` | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-001`; `ECU-PT-ECM`, `ECU-PT-VCU` | `ITP-SSS-001`, `UTP-SSS-001` | `UC-SSS-02` |
| `REQ-PT-SSS-IF-002` | `SWE.2` | Starter relay or 48 V BSG crank-enable command shall use dual-channel hard-wired lines with independent relay contact read-back plus CAN FD diagnostic mirror | Safety actuator path independent of bus arbitration | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-006`; `ECU-PT-ECM` | `STP-SSS-002`, `ITP-SSS-002` | `UC-SSS-03` |
| `REQ-PT-SSS-IF-003` | `SWE.2` | `VehicleSpeed_kph`, `GearState`, `BrakePedal_Pct`, `SupplyVoltage_V` and `ECM_CombustionOk` inputs shall be E2E checked with CRC and live counter before guard evaluation | Protects guard inputs against corruption | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-005`; `ECU-CH-ESC`, `ECU-PT-ECM` | `ITP-SSS-001` | `UC-SSS-03` |
| `REQ-PT-SSS-IF-004` | `SYS.2` | **G-11 prohibition:** no SOME/IP service shall carry `SSS_CrankState`, crank-enable, stop-request or torque-intervention signals; HPC SOME/IP may carry advisory `DriveModeState` only | Ethernet is supervisory only; safety crank loop stays CP/CAN FD and hard-wired | ASIL-D / SEC / P0 | `G-11`; `REQ-PT-IF-006` | `STP-SSS-004`, `ITP-SSS-003` | `UC-SSS-03` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SSS-ENV-001` | `HWE` | SSS electronics shall satisfy UN R10 EMC immunity/emissions and ISO 16750-1:2023 / ISO 16750-2:2023 electrical loads including crank dip, load dump and reverse polarity *(standard scope; levels by OEM)* | Starter solenoid and ignition switching generate severe transients | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-002`, `REQ-PT-ENV-003` | `STP-SSS-002`, `ATP-SSS-003` | `UC-SSS-04` |
| `REQ-PT-SSS-ENV-002` | `HWE` | SSS shall remain operational during `PWR-LV-CRITICAL` cold-crank dip with hold-up capacitance down to 6 V *(illustrative)* and shall inhibit auto-stop below 12 V crank guard *(illustrative)* | Prevents relay chatter and no-start during low supply | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-005`; `ECU-EN-EFUSE`, `ECU-EN-PWR` | `STP-SSS-002`, `ITP-SSS-002` | `UC-SSS-04`, `UC-PT-11` |
| `REQ-PT-SSS-ENV-003` | `HWE` | Under-hood SSS module shall meet 105 deg C ambient class *(illustrative)* and LV 124 electrical/environmental classes with starter-thermal derate | Cranking heat soak and cyclic duty | ASIL-D *(illustrative)* / P1 | `REQ-PT-ENV-001`, `REQ-PT-ENV-003` | `STP-SSS-002` | `UC-SSS-05` |
| `REQ-PT-SSS-ENV-004` | `HWE` | Standby current shall align with µA-class SBC standby *(assumption, G-14)* and contribute to the <= 25 mA aggregate D1 quiescent target *(illustrative)* | Fleet parked-energy budget | QM / P2 | `REQ-PT-ENV-004`; `G-14` | `ATP-SSS-003`, `STP-SSS-002` | `UC-PT-11` |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1, ISO 26262 work products). Every development artefact carries `**Status**: Approved` before its paired test plan executes; every `**Implements**:` directive names requirement or design IDs from the immediately preceding development level. Local toolchain names (`spec-kit-v-model` v0.7.2, `.specify/`, `.opencode/`, `Task.md`, `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`) are plain-code references only.

| Level | Development ID and artefact | Statement / design constraint | Paired test ID | `**Implements**:` target | Gate |
|---|---|---|---|---|---|
| `DOM` | `DOM-SSS-001` Domain intent | Conditional engine auto-stop/restart on `EDGE-LOCAL` with standalone-vs-merged variant policy and no Ethernet in crank loop | `ATP-SSS-001`, `ATP-SSS-003` | `REQ-PT-SSS-FUN-001`, `REQ-PT-SSS-IF-004` | **Status**: Approved |
| `SYS.1` | `SYS1-SSS-001` Stakeholder + safety goals | `SG-PT-SSS-001` unintended crank prevention and `SG-PT-SSS-002` restart-on-demand guarantee; SOTIF review of inappropriate stop/start timing | `ATP-SSS-002`, `ATP-SSS-004` | `DOM-SSS-001` | **Status**: Approved |
| `HAZ` | `HAZ-SSS-001` HARA / hazard analysis | Starter engagement in gear, crank during standstill with door open, loss of restart on brake-vacuum depletion, starter overheat/fire; ASIL-D *(illustrative pending OEM HARA)* | `ATP-SSS-002` | `SYS1-SSS-001` | **Status**: Approved |
| `SYS.2` | `SYS2-SSS-001` TSR + allocation | Allocate guard evaluation, dual-channel crank enable and relay read-back to `ECU-PT-SSS`; combustion confirmation to `ECM`; FFI for merged `ECM`/`HCU` variant | `STP-SSS-001`, `STP-SSS-002`, `STP-SSS-004` | `SYS1-SSS-001`, `REQ-PT-SSS-SAF-003` | **Status**: Approved |
| `HWE` | `HWE-SSS-001` Hardware requirements | `AURIX TC3x`-class lockstep MCU, HSM, PMIC/6 V hold-up, dual hard-wired starter enables with read-back, external watchdog, UN R10 / ISO 16750 | `STP-SSS-002` | `SYS2-SSS-001`, `REQ-PT-SSS-ENV-001`..`004` | **Status**: Approved |
| `SWE.1` | `SWE1-SSS-001` SSR | E2E CRC/counter/timeout and plausibility on guards, dual-inverted crank enable, crank timeout and thermal cool-down, Dem reporting | `ITP-SSS-001`, `ITP-SSS-002` | `SYS2-SSS-001`, `REQ-PT-SSS-SAF-004` | **Status**: Approved |
| `SWE.2` | `SWE2-SSS-001` SW architecture | 4 AUTOSAR CP R24-11 SWCs: `SWC-PT-SSS-CRANK-GUARD`, `SWC-PT-SSS-RESTART-CTL`, `SWC-PT-SSS-PWR-MON`, `SWC-PT-SSS-DIA-SAFE`; FFI from QM diagnostics | `ITP-SSS-003`, `ITP-SSS-004` | `SWE1-SSS-001`, `REQ-PT-SSS-SEC-002` | **Status**: Approved |
| `SWE.3` | `SWE3-SSS-001` Module / detailed design | `StopPermit_Run`, `CrankGuard_Run`, `RestartCtl_Run`, `SupplyMon_Run`, `DiagSafe_Run` with bounded state machines and return enums | `UTP-SSS-001`, `UTP-SSS-002` | `SWE2-SSS-001`, `REQ-PT-SSS-PERF-003` | **Status**: Approved |
| `SWE.4` | `SWE4-SSS-001` Code-level design | Static arrays, bounded loops, dual-inverted enable words, E2E status checks before actuation, MISRA C:2025 / CERT C | `UTP-SSS-003` | `SWE3-SSS-001`, `REQ-PT-SSS-SAF-004` | **Status**: Approved |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-SSS-001`..`004` | `DOM-SSS-001`, `SYS1-SSS-001`, `HAZ-SSS-001` | `REQ-PT-SSS-FUN-001`, `REQ-PT-SSS-SAF-001`, `REQ-PT-SSS-SAF-002` | `**Status**: Approved` on `SYS.1` | Vehicle stop/start cycle and fault-injection prove no unintended crank and bounded restart recovery; SOTIF timing scenarios signed off |
| System | `STP-SSS-001`..`004` | `SYS2-SSS-001`, `HWE-SSS-001` | `SYS2-SSS-001`, `HWE-SSS-001`, `REQ-PT-SSS-IF-004` | `**Status**: Approved` on `HWE` | Crank inhibit < 20 ms; relay read-back fault detected; SecOC replay dropped; no SOME/IP crank path |
| Integration | `ITP-SSS-001`..`004` | `SWE1-SSS-001`, `SWE2-SSS-001` | `SWE1-SSS-001`, `SWE2-SSS-001`, `REQ-PT-SSS-DIA-001` | `**Status**: Approved` on `SWE.2` | E2E faults, `ECM` handshake, `0x29`/`0x27` access and RID `0x0306` neutral interlock pass |
| Unit | `UTP-SSS-001`..`003` | `SWE3-SSS-001`, `SWE4-SSS-001` | `SWE3-SSS-001`, `SWE4-SSS-001`, `REQ-PT-SSS-SAF-004` | `**Status**: Approved` on `SWE.3` | MISRA/CERT clean; inverted-enable mismatch opens relay; 100 percent branch coverage on ASIL-D guards *(illustrative target)* |

```mermaid
flowchart LR
  DOM["DOM SSS 001"] --> S1["SYS1 SSS 001"]
  S1 --> HAZ["HAZ SSS 001"]
  HAZ --> S2["SYS2 SSS 001"]
  S2 --> HWE["HWE SSS 001"]
  S2 --> W1["SWE1 SSS 001"]
  W1 --> W2["SWE2 SSS 001"]
  W2 --> W3["SWE3 SSS 001"]
  W3 --> W4["SWE4 SSS 001"]
  ATP["ATP SSS 001 to 004"] -. verifies .-> S1
  STP["STP SSS 001 to 004"] -. verifies .-> S2
  STP -. verifies .-> HWE
  ITP["ITP SSS 001 to 004"] -. verifies .-> W2
  UTP["UTP SSS 001 to 003"] -. verifies .-> W4
```

---

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    DRV["Driver brake pedal and torque demand"] --> VCU["ECU PT VCU torque arbitration"]
    VCU -->|"CAN FD E2E torque and standstill"| SSS["ECU PT SSS EDGE LOCAL"]
    ESC["ECU CH ESC speed and stability"] -->|"CAN FD E2E VehicleSpeed and brake"| SSS
    ECM["ECU PT ECM combustion and fuel cut"] <-->|"CAN FD E2E crank handshake"| SSS
    HCU["ECU PT HCU hybrid split"] <-->|"CAN FD E2E restart request"| SSS
    PWR["ECU EN EFUSE and PWR LV CRITICAL"] -->|"Supply status and hold up"| SSS
    SSS -->|"Dual hard wired enable and read back"| STR["12 V starter relay or 48 V BSG low voltage MOS"]
    STR --> ENG["Combustion engine"]
    HPC["HPC CENTRAL advisory drive mode only"] -. SOME/IP advisory .-> VCU
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer"]
        S1["SWC PT SSS CRANK GUARD ASIL D"]
        S2["SWC PT SSS RESTART CTL ASIL D"]
        S3["SWC PT SSS PWR MON ASIL D"]
        S4["SWC PT SSS DIA SAFE QM B"]
    end
    subgraph RTE["RTE and VFB with E2E Transformer"]
        E2E["E2E P4 and P11"]
        SECOC["SecOC MAC and freshness"]
    end
    subgraph BSW["Basic Software"]
        COM["CAN FD COM and PduR"]
        DEM["Dem and DCM"]
        WDGM["WdgM alive and logical"]
        WDGI["WdgIf and external watchdog"]
    end
    subgraph HW["Hardware"]
        INV["Dual inverted starter enable"]
        RDBK["Relay contact read back"]
        PMIC["PMIC and 6 V hold up"]
        HSM["HSM secure boot"]
    end
    S1 --> E2E --> COM
    S2 --> INV --> RDBK --> S1
    S3 --> PMIC
    S4 --> DEM
    S1 --> WDGM --> WDGI
    HSM --> SECOC --> COM
```

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> ENGINE_RUNNING : secure_boot_and_guards_ok
    LV_BOOT --> CRANK_INHIBIT : boot_or_signature_fail
    ENGINE_RUNNING --> AUTO_STOP : standstill_and_stop_permit_true
    ENGINE_RUNNING --> CRANK_INHIBIT : gear_or_speed_guard_violation
    AUTO_STOP --> CRANKING : restart_demand_and_starter_budget_ok
    AUTO_STOP --> ENGINE_RUNNING : stop_aborted_before_fuel_cut
    CRANKING --> ENGINE_RUNNING : combustion_confirmed
    CRANKING --> CRANK_ABORT : timeout_or_relay_fault
    CRANK_ABORT --> LIMP_HOME : starter_cooldown_or_retry_limit
    LIMP_HOME --> ENGINE_RUNNING : fault_cleared_and_service_reset
    CRANK_INHIBIT --> [*]
```

**Trace:** `REQ-PT-SSS-SAF-001`..`004`, `REQ-PT-SSS-IF-001`..`004`, `UC-SSS-01`..`UC-SSS-06`.

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-PT-SSS-CRANK-GUARD` — Crank-Permit Envelope and Unintended-Crank Inhibition

**ASIL:** D *(illustrative)* · **Function:** evaluate dual-channel guard inputs and force crank enable false on any violation inside FTTI.

#### Block architecture

```mermaid
flowchart LR
    SPD["Dual speed channels"] --> PLAUS["Inverse slope and delta plausibility"]
    GEAR["Gear and clutch state"] --> ENVELOPE["Crank permit envelope"]
    BRK["Brake and standstill state"] --> ENVELOPE
    PLAUS --> ENVELOPE
    ENVELOPE --> INV["Dual inverted crank inhibit"]
    INV --> OUT["CrankEnable false or permit"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["CrankGuard_Run 10 ms"] --> E2E["E2E and SecOC valid on all guard inputs"]
    E2E -->|no| INHIBIT["Force CrankEnable false and Dem event"]
    E2E -->|yes| DUAL["Dual channel speed and brake agree"]
    DUAL -->|no| INHIBIT
    DUAL -->|yes| STAND["Standstill below threshold and gear neutral or clutch open"]
    STAND -->|no| INHIBIT
    STAND -->|yes| DOOR["Hood and door closed and no ASIL D fault"]
    DOOR -->|no| INHIBIT
    DOOR -->|yes| PERMIT["Assert dual inverted crank permit"]
    INHIBIT --> DEM["Report P251B context and local Dem"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant ESC as "ECU CH ESC and pedal sensors"
    participant VCU as "ECU PT VCU"
    participant GUARD as "SWC PT SSS CRANK GUARD"
    participant RELAY as "Dual starter enable hardware"
    ESC->>GUARD: "Dual speed and brake channels E2E P11 plus SecOC"
    VCU->>GUARD: "Gear torque state and propulsion fault flags E2E P4"
    alt Guard violation or E2E fail
        GUARD->>RELAY: "De energise dual inverted enable within 20 ms"
        GUARD->>VCU: "CrankInhibit active and local Dem"
    else Guards nominal
        GUARD->>RELAY: "Permit evaluation by RESTART CTL"
    end
```

#### State / timing view (10 ms ASIL-D cage)

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> EVALUATE : tick_10ms
    EVALUATE --> PERMIT : all_guards_true
    EVALUATE --> INHIBIT : guard_or_e2e_fail
    PERMIT --> EVALUATE : tick_10ms
    INHIBIT --> EVALUATE : guards_recovered
```

| Aspect | Specification |
|---|---|
| Inputs | Dual `VehicleSpeed_kph`, dual `BrakePedal_Pct`, `GearState`, `ClutchState`, `HoodDoor_State`, `VCU_FaultFlags`, `E2E_Status` |
| Outputs | `CrankPermit`, `CrankInhibit`, `StopPermit`, local Dem events |
| Scheduling | 10 ms periodic *(illustrative)*; WCET 2 ms *(assumption)*; WdgM alive and logical supervision |
| Calibration | `Standstill_Speed_kph` *(illustrative 2 km/h)*, `Brake_Min_Pct` *(illustrative 10 pct)*, `DualDelta_Max_Pct` *(illustrative 5 pct)*, `Guard_Debounce_ms` *(illustrative 20 ms)* |
| Failure modes | Stuck speed channel, E2E counter wrap, welded relay contact, gear sensor implausibility |
| DTC / UDS | `P251B` stop/start inhibit context reported via `ECM`; local Dem `CrankInhibitActive`; DID `0xF4S1` inhibit reasons |

### 6.2 `SWC-PT-SSS-RESTART-CTL` — Crank Execution and Combustion Confirmation

**ASIL:** D *(illustrative)* · **Function:** sequence starter activation, supervise combustion confirmation and handle crank timeout/cool-down.

#### Block architecture

```mermaid
flowchart LR
    REQ["Restart demand from VCU ECM HVAC"] --> ARB["Restart reason arbiter"]
    PERMIT["CrankPermit from GUARD"] --> INV["Dual inverted starter enable"]
    ARB --> INV
    INV --> DRV["Hard wired starter relay or BSG crank"]
    DRV --> MON["Crank timer and combustion confirmation"]
    MON --> COOL["Starter thermal and retry counter"]
    COOL --> OUT["SSS_CrankState E2E P4"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["RestartCtl_Run 10 ms"] --> PERMIT["CrankPermit and dual inverted enable agree"]
    PERMIT -->|no| ABORT["De energise starter and log inhibit"]
    PERMIT -->|yes| BUDGET["Starter thermal and 12 V budget available"]
    BUDGET -->|no| LIMP["LIMP HOME and starter cool down"]
    BUDGET -->|yes| CRANK["Assert starter enable and start crank timer"]
    CRANK --> CONF["ECM combustion confirmed before timeout"]
    CONF -->|yes| RUN["Release starter and publish engine running"]
    CONF -->|no| ABORT
    ABORT --> DEM["Report crank abort and retry counter"]
    LIMP --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant VCU as "ECU PT VCU"
    participant CTL as "SWC PT SSS RESTART CTL"
    participant ECM as "ECU PT ECM"
    participant STR as "Starter relay or 48 V BSG"
    VCU->>CTL: "Driver torque demand restart request E2E P4"
    CTL->>CTL: "Check CrankPermit and thermal budget"
    alt Permit denied
        CTL->>VCU: "CrankInhibit and no start reason"
    else Permit granted
        CTL->>STR: "Dual inverted hard wired crank enable"
        CTL->>ECM: "CrankActive over CAN FD E2E"
        ECM-->>CTL: "CombustionConfirmed or CrankTimeout"
        alt Combustion confirmed
            CTL->>STR: "Release starter enable"
            CTL->>VCU: "EngineRunning"
        else Crank timeout
            CTL->>STR: "Release starter and enforce cool down"
            CTL->>VCU: "CrankAbort and LIMP HOME request"
        end
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> CRANKING : permit_budget_and_request_ok
    IDLE --> INHIBITED : permit_or_budget_fail
    CRANKING --> RUNNING : combustion_confirmed
    CRANKING --> ABORT : crank_timeout_or_relay_fault
    ABORT --> COOLDOWN : retry_count_below_limit
    ABORT --> LIMP_HOME : retry_limit_reached
    COOLDOWN --> IDLE : thermal_budget_recovered
    RUNNING --> IDLE : engine_running_ack
```

| Aspect | Specification |
|---|---|
| Inputs | `CrankPermit`, restart reasons, `ECM_CombustionOk`, `SupplyVoltage_V`, `StarterTemp_Est_degC`, crank history |
| Outputs | `CrankEnable` / `CrankEnableInv`, `SSS_CrankState` (E2E P4 + SecOC), `CrankAbort`, `LimpHome_Request` |
| Scheduling | 10 ms periodic *(illustrative)* plus 1 ms hard-interrupt abort *(assumption)*; WCET 3 ms *(assumption)* |
| Calibration | `CrankTimeout_ms` *(illustrative 1500–3000 ms)*, `MaxCrankAttempts` *(illustrative 3)*, `StarterCoolDown_s` *(illustrative 30 s)*, `BSG_CrankTorque_Nm` *(illustrative)* |
| Failure modes | Starter relay weld, BSG inverter fault, battery sag, no combustion (fuel/ignition), crank timeout |
| DTC / UDS | `P0617`, `P0618`, `P251B`; RID `0x0306` relay test at neutral/engine-off; DID `0xF4S2` starter thermal counter |

### 6.3 `SWC-PT-SSS-PWR-MON` — Crank-Voltage Guard and Low-Voltage Survival

**ASIL:** D *(illustrative)* · **Function:** monitor `PWR-LV-CRITICAL`, inhibit auto-stop under low supply and keep SSS alive through cold-crank dip.

#### Block architecture

```mermaid
flowchart LR
    SUP["12 V rail and PMIC status"] --> FILT["Window comparator and filtered ADC"]
    FILT --> GUARD["Crank voltage guard"]
    GUARD --> SHED["Non safety load shed request"]
    GUARD --> STOPINH["Auto stop inhibit flag"]
    PMIC["Hold up capacitance"] --> FILT
```

#### Decision flowchart

```mermaid
flowchart TD
    START["SupplyMon_Run 10 ms"] --> UV["Supply above 6 V hold up floor"]
    UV -->|no| SAFE["Open starter enable and inhibit auto stop"]
    UV -->|yes| CG["Supply above crank guard voltage"]
    CG -->|no| INH["Inhibit auto stop and request load shed"]
    CG -->|yes| OK["Permit normal stop and restart budget"]
    SAFE --> DEM["Report local undervoltage event"]
    INH --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant PWR as "ECU EN EFUSE and PWR LV CRITICAL"
    participant MON as "SWC PT SSS PWR MON"
    participant CTL as "SWC PT SSS RESTART CTL"
    PWR->>MON: "Supply voltage V and eFuse load shed status"
    alt Dip below hold up floor
        MON->>CTL: "CrankInhibit and starter de energise"
        MON->>PWR: "Shed non safety loads"
    else Below crank guard
        MON->>CTL: "Auto stop inhibit"
    else Nominal
        MON->>CTL: "Supply budget OK"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> NOMINAL
    NOMINAL --> CRANK_GUARD : voltage_below_guard
    NOMINAL --> UNDERVOLTAGE : voltage_below_holdup
    CRANK_GUARD --> NOMINAL : voltage_recovered
    CRANK_GUARD --> UNDERVOLTAGE : voltage_below_holdup
    UNDERVOLTAGE --> NOMINAL : supply_recovered_and_self_test_ok
```

| Aspect | Specification |
|---|---|
| Inputs | `SupplyVoltage_V`, PMIC reset status, `ECU-EN-EFUSE` shed acknowledgement, `CrankActive` |
| Outputs | `AutoStopInhibit`, `CrankVoltageGuardOk`, `LoadShed_Request`, local Dem events |
| Scheduling | 10 ms task plus hardware window comparator *(assumption)*; undervoltage relay disable in hardware |
| Calibration | `HoldUpFloor_V` *(illustrative 6 V)*, `CrankGuard_V` *(illustrative 11.5 V)*, `LoadShed_Debounce_ms` *(illustrative 50 ms)* |
| Failure modes | Battery ageing, alternator failure, jump-start transient, eFuse nuisance trip |
| DTC / UDS | Local `SssSupplyUndervoltage`; contributes context to `P0617`/`P251B` freeze frame |

### 6.4 `SWC-PT-SSS-DIA-SAFE` — Diagnostic Interlock, OTA Rollback and FFI Supervision

**ASIL:** QM/B *(illustrative)* · **Function:** gate UDS writes/routines, enforce signed A/B rollback and maintain FFI with ASIL-D crank partitions.

#### Block architecture

```mermaid
flowchart LR
    UDS["DCM UDS 0x29 or 0x27"] --> AUTH["Authentication and role gate"]
    AUTH --> INTER["Neutral engine off standstill interlock"]
    INTER --> RID["RID 0x0306 actuator test"]
    OTA["A B slot and anti rollback"] --> SIG["Signature check and rollback"]
    SIG --> GATE["Partition FFI and WdgM supervision"]
    GATE --> DEM["Dem and security event log"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["DiagSafe_Run event driven"] --> AUTH["0x29 Authentication or 0x27 SecurityAccess passed"]
    AUTH -->|no| NRC["Return NRC 0x34 and log security event"]
    AUTH -->|yes| STATE["Engine off neutral and standstill"]
    STATE -->|no| NRC2["Return NRC 0x22 conditionsNotCorrect"]
    STATE -->|yes| EXEC["Execute RID 0x0306 or DID write"]
    EXEC --> SLOT["Verify signed A B slot and anti rollback"]
    SLOT -->|fail| ROLL["Roll back last known good slot"]
    SLOT -->|pass| OK["Commit calibration after watchdog self test"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant TEST as "Authorised tester via ECU NW CGW"
    participant DIA as "SWC PT SSS DIA SAFE"
    participant GUARD as "SWC PT SSS CRANK GUARD"
    participant OTA as "Bootloader A B slots"
    TEST->>DIA: "UDS 0x29 Authentication then 0x31 0x0306"
    DIA->>GUARD: "Check engine off neutral standstill interlock"
    alt Interlock fail
        DIA-->>TEST: "NRC 0x22 conditionsNotCorrect"
    else Interlock pass
        DIA->>TEST: "Controlled relay test result"
        TEST->>OTA: "Signed calibration image with anti rollback counter"
        OTA-->>DIA: "Signature status and slot activation"
        alt Signature fail
            DIA->>OTA: "Roll back to last known good slot"
        end
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> LOCKED
    LOCKED --> AUTHENTICATED : auth_0x29_or_0x27_ok
    LOCKED --> LOCKED : auth_fail_logged
    AUTHENTICATED --> INTERLOCK_CHECK : write_or_routine_requested
    INTERLOCK_CHECK --> SERVICE : engine_off_neutral_standstill
    INTERLOCK_CHECK --> LOCKED : conditions_not_correct
    SERVICE --> VERIFY_SLOT : signed_image_requested
    VERIFY_SLOT --> LOCKED : rollback_completed
    VERIFY_SLOT --> AUTHENTICATED : slot_verified
```

| Aspect | Specification |
|---|---|
| Inputs | UDS requests via `ECU-NW-CGW`, engine/gear/standstill state, OTA slot signature, WdgM status |
| Outputs | UDS responses, NRC `0x22`/`0x34`, rollback command, security event log |
| Scheduling | Event-driven QM partition with FFI from 10 ms ASIL-D crank tasks; never blocks ASIL-D runnables |
| Calibration | `AuthFail_Threshold` *(illustrative 5)*, `Service_MaxDuration_ms` *(illustrative 500 ms)* |
| Failure modes | Brute-force diagnostic auth, unsigned calibration, routine executed while vehicle moving, OTA slot corruption |
| DTC / UDS | `0x29` Authentication preferred over `0x27` SecurityAccess; RID `0x0306` neutral/engine-off only; security DTC and audit log |

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC / local event | Condition | Detection SWC | Safe state | UDS / DID / RID |
|---|---|---|---|---|
| `P251B` Engine Stop/Start Inhibit | Guard or supply inhibit prevents auto-stop or restart | `SWC-PT-SSS-CRANK-GUARD`, `SWC-PT-SSS-PWR-MON` | Starter open; `ECM` keeps engine running or `LIMP_HOME` | `0x19`, DID `0xF4S1`, freeze frame with supply and gear |
| `P0617` Starter Relay Circuit High | Relay contact or driver stuck high / weld detected by read-back | `SWC-PT-SSS-RESTART-CTL`, `SWC-PT-SSS-DIA-SAFE` | Dual-inverted enable forced false; `LIMP_HOME` | `0x19`, `0x14`, RID `0x0306` blocked until repaired |
| `P0618` Starter Relay Circuit Low | Open coil / driver fault during crank | `SWC-PT-SSS-RESTART-CTL` | Crank abort; retry limited by thermal counter | `0x19`, DID `0xF4S2` starter thermal counter |
| `U0100` Lost Communication with ECM | E2E/SecOC timeout on `ECM_CombustionOk` | `SWC-PT-SSS-CRANK-GUARD`, `SWC-PT-SSS-RESTART-CTL` | No crank; `VCU` torque arbitration safe state | `0x19`, freeze frame with E2E counter |
| `CrankInhibitActive` (local Dem) | Gear/speed/brake guard violation | `SWC-PT-SSS-CRANK-GUARD` | Hard-wired starter de-energise < 20 ms *(illustrative)* | `0x22` DID `0xF4S1` |
| `SssSupplyUndervoltage` (local Dem) | Supply below hold-up floor *(illustrative 6 V)* | `SWC-PT-SSS-PWR-MON` | Auto-stop inhibit; non-safety load shed; relay open | `0x19`, freeze frame with supply voltage |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **G-01 — goal-derived ASIL and standalone-vs-merged variant.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) assigns ASIL to safety goals, not to catalogued ECU products. The 01c catalogue marks `SSS` as a merged/derived variant, and domain `REQ-PT-CFG-005` states standalone `SSS` is selectable only when its functions are not absorbed into `ECM` or `HCU`. `REQ-PT-SSS-SAF-001`..`002` and `REQ-PT-SSS-CFG-003` therefore mark ASIL-D as *(illustrative pending OEM HARA)* and explicitly forbid dual standalone plus merged crank authority.
2. **G-11 — no SOME/IP in the crank or torque loop.** [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) defines fast/slow torque paths and powertrain coordinator interfaces on Classic Platform; [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [AUTOSAR Adaptive Platform overview](https://www.autosar.org/standards/adaptive-platform) define Signal-to-Service Translation between CP signals and SOME/IP events. `REQ-PT-SSS-IF-004` prohibits SOME/IP for all crank/stop/torque signals.
3. **G-06 — 48 V BSG power stage is not SiC.** The D1 web-evidence [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) records that 48 V BSG uses low-voltage MOS power stages while SiC belongs to 400/800 V HV traction inverters. `REQ-PT-SSS-CFG-002` and `SWC-PT-SSS-RESTART-CTL` explicitly bind 48 V BSG crank to low-voltage MOS with no SiC claim.
4. **E2E and SecOC reality.** [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) specifies Profile 4 (16-bit counter, 32-bit CRC, 32-bit Data ID, 16-bit length) and Profile 11 (4-bit counter, CRC-8-SAE J1850, 12/16-bit Data ID); [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) specifies PDU-level MAC and freshness. Both are optional and selected per PDU by project design.
5. **ISO 14229-1:2026 diagnostic security and SOTIF.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (Edition 4, June 2026) retains distinct `0x27` SecurityAccess and `0x29` Authentication (APCE / challenge-response); `REQ-PT-SSS-SEC-003` selects `0x29` preferred with `0x27` fallback. [ISO 21448:2022](https://www.iso.org/standard/77490.html) SOTIF applies to *correct but inappropriate* auto-stop/restart timing (for example stop on a downhill queue or restart chatter), addressed by `ATP-SSS-004` scenario coverage.
6. **Catalogue deviations and calibration ledger.** Catalogue row `USER-10` lists `EDGE-LOCAL` / `AURIX TC3x` / `CAN FD` / `ASIL-D` / `EDGE`, consistent with `G1`, but does not specify: (a) standalone-vs-`ECM`/`HCU` merge arbitration (`REQ-PT-CFG-005`); (b) 48 V BSG vs 12 V starter power-stage split (`G-06`); (c) hard-wired dual-channel starter enable and relay read-back; (d) µA-class standby versus mA legacy quiescent (`G-14`). Open calibration ledger: `Standstill_Speed_kph`, `Brake_Min_Pct`, `DualDelta_Max_Pct`, `Guard_Debounce_ms`, `CrankTimeout_ms`, `MaxCrankAttempts`, `StarterCoolDown_s`, `HoldUpFloor_V` and `CrankGuard_V` *(all illustrative)* require OEM safety and calibration sign-off.

---

## References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018 — Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-4:2018 — Functional safety — Part 4: Product development at the system level — https://www.iso.org/standard/68386.html (accessed 2026-12-26)
3. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
4. ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
5. ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
6. AUTOSAR CP R24-11 — Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
7. AUTOSAR CP R24-11 — Explanation of Layered Software Architecture — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-26)
8. AUTOSAR — Adaptive Platform overview (Signal-to-Service Translation) — https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-26)
9. AUTOSAR FO R24-11 — E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
10. AUTOSAR CP R24-11 — Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
11. UN Regulation No. 10, 07 series amendment 4 (R10r6am4e) — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
12. ISO 16750-1:2023 and ISO 16750-2:2023 — Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
13. SAE J2012:202509 — Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
14. VDA QMC — Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)

