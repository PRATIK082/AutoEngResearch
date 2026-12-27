# ECU-D1-OBM ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-d1-obm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-d1-obm.md).

# ECU-D1-OBM — On-Board Monitoring (OBM), IUPR & Environmental Vehicle Passport Supervisor vECU Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-D1-OBM` · **Canonical name:** On-Board Monitoring (OBM), IUPR & Environmental Vehicle Passport Supervisor vECU · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook
**Baseline / provenance:** [COVERAGE_MANIFEST.md](./COVERAGE_MANIFEST.md) Wave B addition `DERIVED` from [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 1 and §3 (`P0`, `Production-emerging`, `D1`); anchored to [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) D1 homologated emissions nodes `ECU-PT-ECM` / `ECU-PT-PCM` and D1 gaps `G-03`, `G-12`
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) · **Reality ledger:** [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) gap `G-03`, `G-12`
**Governing documents:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md)
**Date / evidence access:** 2026-12-26 · **V-Model gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA/TARA, emissions type-approval authority and calibration sign-off *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-D1-OBM` is the **regulatory supervision vECU** that owns lifetime on-board monitoring (OBM) status, in-use performance ratio (IUPR) integrity, the Environmental Vehicle Passport (EVP) data object set, harmonised driver warnings and use-limit inducement under UN R180 OBM/EVP, with UN R154 and UN R83 as the OBD/IUPR foundation. It is **not** a new physical control unit bolted onto a zone: it is a functionally separated, type-approval-bound software partition instantiated on the **homologated emissions controller** `ECU-PT-ECM` / `ECU-PT-PCM` at `EDGE-LOCAL`, consuming E2E/SecOC-protected raw evidence from `ECU-PT-SCR`, `ECU-PT-EGR`, `ECU-PT-AEX`, `ECU-PT-FIC`, `ECU-PT-TC`, `ECU-PT-FUEL` and the zonal hosts, and publishing unencrypted OBD/OBM data through `ECU-NW-DIAG`.

**Why a separate canonical ID is required.** [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §3 records that UN R180 OBM/EVP status, NOx/PM monitoring status, driver warning and harmonised inducement are approval-level obligations tracing across `ECU-PT-ECM`, `ECU-PT-PCM`, aftertreatment and the OBD port, while D1 gap `G-03` forbids moving OBD/OBM ownership to `ZCU` actuator drivers. The 153-entry catalogue has no owner for UN R180 §7.3 OBM status, Annex 5 warning/inducement, EVP data objects, IUPR numerator/denominator integrity or the 2,400 km no-repair start-prevention ladder; `ECU-PT-ECM` owns the underlying OBD monitors and torque path, and `ECU-PT-SCR` explicitly relays raw NOx/DEF evidence only ([ecu-pt-scr.md](./ecu-pt-scr.md) `REQ-PT-SCR-DIA-001`, `REQ-PT-SCR-DIA-003`). `ECU-D1-OBM` supplies the **single legal status, passport and inducement authority** across that distributed evidence chain.

**Working concept in one paragraph.** After HSM-backed authenticated secure boot and signed variant/type-approval dataset binding, `SWC-D1-OBM-EVID` gathers time-resolved NOx, particulate/soot, DEF, EGR, boost, fuel and odometer evidence over CAN FD with AUTOSAR E2E and SecOC freshness checks, rejecting stale or unauthenticated frames fail-silent. `SWC-D1-OBM-STATUS` matures UN R180 §7.3 OBM monitoring status (`Normal`, `Intermediate`, `Error`) for NOx and PM monitor families and arbitrates OBD readiness; `SWC-D1-OBM-IUPR` increments numerator/denominator counters per UN R83 Annex 11 with the 0.1 ratio floor and tamper-evident NvM mirroring; `SWC-D1-OBM-EVP` maintains the EVP data object set and serves read-only unencrypted OBD/OBM data at the standard link connector via `ECU-NW-DIAG` (ISO 15031-5 and SAE J1979-2 OBDonUDS migration); `SWC-D1-OBM-INDUCE` drives the Annex 5 escalating driver warning and 2,400 km no-repair start-prevention ladder through `HPC-COCKPIT` (display only) and `ECU-PT-ECM` (start/torque interlock at standstill). Diagnostic writes, EVP resets and calibration changes require `0x29` Authentication (preferred) or `0x27` SecurityAccess (legacy) under ISO 14229-1:2026; reading regulated OBD/OBM data stays unencrypted by law. On evidence loss, counter corruption or status ambiguity, the vECU fails **fail-silent on status publication** (no fabricated `Normal` claim), retains last authenticated status with a stored OBM-compliance event, and requests the minimum-risk no-inducement-safe fallback *(assumption)* so that a software fault cannot cause an unintended stall or in-motion torque cut.

### 1.1 Placement gate G1–G5 decision for `ECU-D1-OBM`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-D1-OBM` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Not triggered** for status maturity and IUPR; **interface-triggered** only for start-prevention gating through `ECU-PT-ECM` torque/start path | No dedicated `EDGE-LOCAL` regulatory box; host on homologated `ECU-PT-ECM`/`PCM` ASIL-D MCU with MPU-guarded partition |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered.** No direct actuator or sensor I/O; all evidence arrives over CAN FD with E2E/SecOC | No `ZCU` instantiation; `ZCU-FR/RL/RR` remain raw-evidence relays only (`G-03`) |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Triggered.** OBM status, EVP and inducement span ECM, aftertreatment, ZCU actuators, odometer and HMI | Single regulatory supervisor on the type-approved emissions node; `HPC-CENTRAL` may carry advisory telemetry mirrors only, never legal status |
| `G4` | Shared / split logic with supervisor | **Triggered.** Split between raw evidence producers (`ECM`, `PCM`, ZCUs), legal OBM/EVP/IUPR authority (`ECU-D1-OBM`) and display/torque actuators (`HPC-COCKPIT`, `ECM`) | Explicit `**Implements**:` ownership firewall; zonal SWCs forbidden from MIL, IUPR, OBM status or OBD-port publication |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered.** Homologated OBM maturity thresholds, IUPR denominator definitions and EVP object schema are type-approval-frozen datasets | Signed, version-locked calibration dataset bound at secure boot; OTA/calibration updates require UN R156 01 series RXSWIN and anti-rollback |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL` on homologated `ECU-PT-ECM` / `ECU-PT-PCM` (AURIX TC3x/TC4x class), ASIL-D safety island plus MPU-guarded QM-legislated OBM partition | Host follows [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) D1 rows `USER-01`, `WEB-A3`; `DERIVED` vECU function, not a separate hardware ECU |
| SoC class | AURIX TC3x/TC4x class 32-bit lockstep MCU with HSM, NvM/EEPROM emulation, CAN FD and Ethernet gateway bridge *(illustrative selection from catalogue)* | ASIL-B *(illustrative)* warning/inducement interface partition, QM-legislated status/IUPR/EVP partition; FFI from ASIL-D engine control *(assumption)* |
| Stack | AUTOSAR Classic Platform R24-11 with Dem, Dcm, FiM, NvM, WdgM, CRC and E2E Profile 4 / Profile 11 plus SecOC on CAN FD evidence PDUs; ISO 15031-5 OBD and SAE J1979-2 OBDonUDS at `ECU-NW-DIAG`; UDS on DoCAN/DoIP via `ECU-NW-CGW`; SOME/IP **not** used for legal OBM or inducement signals (`G-11`, `G-15`) | Profile chosen per PDU per [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Power / thermal envelope | 12 V nominal, 9–16 V functional range *(illustrative)*; incremental 0.3–0.8 W host share *(assumption)*; -40..+125 deg C qualified AURIX class *(illustrative)*; standby contribution within ECM SBC quiescent budget *(assumption, cf. G-14)* | NvM retention of IUPR and EVP counters across `PWR-LV-CRITICAL` dips and battery disconnect is mandatory |
| Memory / CPU budget | 1–2 MB Flash and 128–256 KB RAM host share *(assumption)*; 10 kB+ NvM for IUPR/EVP journal and freeze frames *(assumption)*; OBM task set <= 10 percent ECM CPU at 100 ms / 1 s cages *(assumption)* | Static allocation; monotonic counter journal with CRC and dual-inverted redundancy |
| Safety target | QM (legislated emissions compliance) plus ASIL-B *(illustrative pending OEM HARA)* for the warning/inducement-to-torque/start interlock interface; ISO 26262-9:2018 Clause 5.4.9 / Table 1 SEooC-FFI and safety-element interaction caveats apply | Legal inducement is not itself a safety goal; unintended in-motion torque intervention is the ISO 26262 hazard to bound |
| Security target | SEC P0 under ISO/SAE 21434 and UN R155 [2025/5]; UN R156 01 series (in force 2026-06-04) for signed OBM calibration and EVP schema updates | Read-only OBD/OBM data unencrypted per UN R83/R154/R180; write/erase/authentication separated |

### 1.3 Variant applicability

| Variant | `ECU-D1-OBM` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | **OBM emissions subset inactive.** No NOx/PM tailpipe monitors or IUPR; EVP battery-durability and energy-consumption passport objects remain active under UN R180 EVP where applicable *(assumption pending market applicability)* | `SWC-D1-OBM-EVID` (EV energy/battery inputs only), `SWC-D1-OBM-EVP` active; `STATUS`, `IUPR`, `INDUCE` disabled by signed variant binding |
| `VAR-PSUV-001` (Premium SUV, ICE or hybrid) | Full NOx + PM OBM, IUPR and EVP; Annex 5 warning and 2,400 km no-repair ladder enabled for applicable markets *(assumption)* | All 5 SWCs active; passenger-car OBM thresholds, OBD-port OBDonUDS migration path |
| `VAR-CVAN-001` (Commercial van, diesel or hybrid) | Full NOx + PM OBM with long-duration time-resolved evidence buffering and fleet depot EVP readout; extended durability and IUPR general denominator *(illustrative)* | All 5 SWCs active; heavy-duty NOx/PM monitor maturity, extended NvM journal depth, fleet warning text set |

**Trace:** `REQ-D1-OBM-CFG-001`..`003`, `REQ-PT-CFG-001`, `REQ-PT-DIA-004`, `UC-OBM-01`..`06`, [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md).

---

## 2. Use-Case Catalogue (`UC-OBM-01..06`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-OBM-01` Lifetime NOx/PM OBM status maturity | `ECU-D1-OBM`, `ECU-PT-ECM`, `ECU-PT-SCR`, authority OBD reader | Cumulative drive-cycle evidence from NOx, PM/soot, DEF and EGR monitors crosses maturity boundary | E2E/SecOC evidence valid; signed OBM dataset bound at boot; ignition cycle and odometer plausible | UN R180 §7.3 OBM status `Normal` / `Intermediate` / `Error` computed and exposed unencrypted at OBD port; no ZCU assertion of status | Fail-silent on status claim; last authenticated status plus `ObmEvidenceInvalid` event | `REQ-D1-OBM-FUN-001`, `REQ-D1-OBM-DIA-001`; `G-03`, `G-12` |
| `UC-OBM-02` IUPR numerator/denominator accrual and 0.1 floor audit | `SWC-D1-OBM-IUPR`, `ECU-PT-ECM`, type-approval inspector | Monitor completion conditions satisfied on a qualifying drive cycle | Specific and general denominators tracked per UN R83 Annex 11; NvM CRC valid | Numerator and denominator increment with 0.1 in-use-performance floor; tamper-evident snapshot reportable via OBD/UDS | Freeze counters on NvM CRC mismatch; log `IuprIntegrityFault`, never reset counters without authenticated service | `REQ-D1-OBM-FUN-002`, `REQ-D1-OBM-DIA-003` |
| `UC-OBM-03` EVP data object set generation and workshop readout | `SWC-D1-OBM-EVP`, `ECU-NW-DIAG`, independent operator | EVP request via OBD/OBDonUDS or authenticated UDS `0x22`/`0x19` | Read-only OBD path unencrypted; any EVP reset/write gated by `0x29` Authentication or `0x27` SecurityAccess | Coherent EVP snapshot of OBM status, emissions-relevant DTCs, mileage, fuel/energy and battery-durability data objects with integrity tag | Deny write and log security event on failed authentication; preserve immutable journal | `REQ-D1-OBM-FUN-003`, `REQ-D1-OBM-SEC-003`, `REQ-D1-OBM-DIA-004` |
| `UC-OBM-04` Escalating driver warning and 2,400 km use-limit inducement | `SWC-D1-OBM-INDUCE`, `HPC-COCKPIT`, `ECU-PT-ECM` | Persistent `Error` OBM status without repair beyond calibrated distance-to-inducement ladder | Standstill interlock verified before start prevention; warning display channel alive; no in-motion torque-cut authority in `ECU-D1-OBM` | Annex 5 driver warning escalates; after 2,400 km without repair *(UNECE 2026-03-11 press release)* start prevention requested through `ECU-PT-ECM` at standstill | No in-motion torque cut; minimum-risk fallback if warning channel or standstill signal invalid | `REQ-D1-OBM-FUN-004`, `REQ-D1-OBM-SAF-001`, `REQ-D1-OBM-PERF-002` |
| `UC-OBM-05` Tamper, spoof and replay defence on OBM evidence | `SWC-D1-OBM-EVID`, `ECU-SY-SEC`, `ECU-NW-CGW` | Replayed NOx/odometer CAN FD frame, spoofed OBM status from ZCU, or unauthenticated EVP erase attempt | SecOC freshness and E2E counters active; HSM-backed boot verified | Rejected frame counted as security event; no OBM status escalation from untrusted source; IDS mirror notified | Fail-silent on evidence gap; hold last authenticated status | `REQ-D1-OBM-SEC-001`, `REQ-D1-OBM-SEC-002`, `REQ-D1-OBM-IF-003` |
| `UC-OBM-06` Signed OBM calibration and RXSWIN update | Authorised tester, OTA backend, `ECU-SY-UCM` | UDS `0x2E`/`0x31`/`0x34` OBM calibration or EVP schema update with UN R156 01 series RXSWIN | `0x29` Authentication passed; standstill and engine-off interlock; A/B slot verified | Signed dataset activated with anti-rollback; IUPR/EVP counters preserved across activation | Roll back to last known-good slot; preserve counters and event log | `REQ-D1-OBM-SEC-004`, `REQ-D1-OBM-CFG-002` |

---

## 3. Mandatory Requirement Types (8 Groups, 36 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Every row traces to canonical D1 IDs in [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md), to [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 1 / §6 row 1, and to gap ledger `G-03`, `G-12`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-D1-OBM-FUN-001` | `SYS.2` | `ECU-D1-OBM` shall aggregate E2E/SecOC-verified time-resolved NOx and PM/soot evidence plus auxiliary signals from `ECU-PT-ECM`, `ECU-PT-SCR`, `ECU-PT-EGR`, `ECU-PT-AEX`, `ECU-PT-TC` and `ECU-PT-FUEL` and mature UN R180 §7.3 OBM monitoring status `Normal` / `Intermediate` / `Error` for NOx and PM monitor families | UN R180 §7.3 OBM status and Annex 5 warning basis across homologated emissions chain | QM (legislated) / P0 | `G-03`, `G-12`; `REQ-PT-DIA-004`; `ECU-PT-ECM`, `ECU-PT-SCR` | `ATP-OBM-001`, `ITP-OBM-001` | `UC-OBM-01` |
| `REQ-D1-OBM-FUN-002` | `SWE.1` | `ECU-D1-OBM` shall maintain per-monitor IUPR numerator and denominator counters under UN R83 Annex 11 including the 0.1 in-use-performance floor, with CRC-protected NvM persistence across power cycles and reset only via authenticated service | UN R83 Annex 11 IUPR floor and lifetime unencrypted reporting | QM (legislated) / P0 | `REQ-ECM-DIA-005`; `G-12`; `ECU-PT-ECM` | `ATP-OBM-003`, `UTP-OBM-002` | `UC-OBM-02` |
| `REQ-D1-OBM-FUN-003` | `SYS.2` | `ECU-D1-OBM` shall generate and expose a coherent Environmental Vehicle Passport (EVP) data object set containing OBM status, emissions-relevant DTCs, odometer, fuel/energy and applicable battery-durability objects with an integrity tag | UN R180 EVP and §7.9 in-vehicle environmental data obligation | QM (legislated) / P0 | `G-12`; `REQ-PT-DIA-004`; `ECU-PT-BMS` | `ATP-OBM-003`, `ITP-OBM-003` | `UC-OBM-03` |
| `REQ-D1-OBM-FUN-004` | `SYS.2` | `ECU-D1-OBM` shall drive an escalating driver warning and harmonised use-limit inducement ladder including 2,400 km no-repair start prevention through `HPC-COCKPIT` display and `ECU-PT-ECM` standstill start interlock | UNECE 2026-03-11 press release; UN R180 Annex 5 user warnings and harmonised inducement | QM (legislated) / ASIL-B interface *(illustrative)* / P0 | [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §6 row 1; [UNECE press release](https://unece.org/environment/press/new-un-regulation-will-ensure-lifetime-monitoring-vehicle-pollution) | `ATP-OBM-002`, `STP-OBM-001` | `UC-OBM-04` |
| `REQ-D1-OBM-FUN-005` | `SWE.1` | On evidence loss, counter corruption or status ambiguity, `ECU-D1-OBM` shall suppress fabricated `Normal` status claims, retain the last authenticated status with an `ObmEvidenceInvalid` event and notify `ECU-PT-ECM` | Fail-silent regulatory honesty; no false compliance assertion | QM (legislated) / P0 | `G-03`, `G-12`; `REQ-D1-OBM-SAF-003` | `ITP-OBM-002`, `UTP-OBM-001` | `UC-OBM-01`, `UC-OBM-05` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-D1-OBM-PERF-001` | `SYS.2` | Evidence acquisition shall run on a 100 ms periodic cage *(illustrative)* and OBM status maturity shall complete within 1 s after the maturity trigger *(illustrative)* | Time-resolved NOx/PM signals without overloading emissions control task | QM (legislated) / P1 | `G-12`; `ECU-PT-ECM` | `STP-OBM-001`, `ITP-OBM-001` | `UC-OBM-01` |
| `REQ-D1-OBM-PERF-002` | `SYS.2` | Driver warning display request shall be issued within 2 s *(illustrative FTTI assumption)* of a confirmed `Error` status transition, and start-prevention interlock shall be evaluated only when standstill is validated for >= 1 s *(assumption)* | Bounds warning latency while excluding in-motion torque intervention | ASIL-B *(illustrative)* / P0 | `REQ-D1-OBM-SAF-001`; `ECU-PT-ECM` | `STP-OBM-003`, `ITP-OBM-004` | `UC-OBM-04` |
| `REQ-D1-OBM-PERF-003` | `SWE.3` | Stale, counter-broken or MAC-failed evidence frames shall be rejected within one acquisition cycle *(illustrative 100 ms)* and logged with source PDU ID | Prevents spoofed or replayed evidence from maturing false status | SEC P0 | `REQ-D1-OBM-SEC-002`; `ECU-SY-SEC` | `ITP-OBM-002`, `UTP-OBM-001` | `UC-OBM-05` |
| `REQ-D1-OBM-PERF-004` | `SWE.2` | OBM partition WCET shall be below 10 percent of the host ECM task budget *(assumption)* with FFI from ASIL-D engine control and QM diagnostic tasks measured under ISO 26262-4 | Guarantees no interference with homologated engine control | ASIL-B / QM *(illustrative)* / P1 | `REQ-PT-PERF-006`; `ECU-PT-ECM` | `STP-OBM-003`, `ITP-OBM-004` | `UC-OBM-04` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-D1-OBM-SAF-001` | `SYS.1` | Safety Goal `SG-D1-OBM-001`: an `ECU-D1-OBM` warning/inducement interface fault shall not cause unintended in-motion torque reduction, engine stall or start denial outside the standstill state; inducement request defaults to no in-motion intervention *(illustrative pending OEM HARA)* | ISO 26262 goal-derived ASIL (G-01) for safety-element interaction; legal inducement itself is QM | ASIL-B *(illustrative)* / P0 | `REQ-PT-SAF-006`; `ECU-PT-ECM`; ISO 26262-9:2018 Clause 5.4.9 / Table 1 | `ATP-OBM-002`, `STP-OBM-001` | `UC-OBM-04` |
| `REQ-D1-OBM-SAF-002` | `SYS.2` | TSR `TSR-D1-OBM-01`: standstill validation (`VehicleSpeed_kph` below calibrated threshold and transmission Park/Neutral) shall be independent of the warning display path and read back before start-prevention request | Single-fault tolerance on the legal start-interlock interface | ASIL-B *(illustrative)* / P0 | `REQ-D1-OBM-SAF-001`; `ECU-PT-ECM` | `STP-OBM-003`, `ITP-OBM-004` | `UC-OBM-04` |
| `REQ-D1-OBM-SAF-003` | `SWE.1` | SSR `SSR-D1-OBM-01`: all evidence PDUs shall pass E2E CRC, live counter and timeout checks plus SecOC MAC/freshness before use in OBM status, IUPR or EVP calculation | AUTOSAR E2E black-channel and SecOC replay detection | QM/SEC + ASIL-B interface *(illustrative)* / P0 | `REQ-PT-SAF-005`; `ECU-SY-SEC` | `UTP-OBM-001`, `ITP-OBM-002` | `UC-OBM-01`, `UC-OBM-05` |
| `REQ-D1-OBM-SAF-004` | `SWE.4` | Inducement request and standstill-enable words shall use dual-inverted storage with independent read-back and WdgM alive/logical supervision in the ASIL-B interface partition | Detects stuck-at faults in start-interlock storage | ASIL-B *(illustrative)* / P1 | `REQ-PT-SAF-006`; `ECU-PT-ECM` | `UTP-OBM-003` | `UC-OBM-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-D1-OBM-SEC-001` | `SYS.2` | Host shall verify HSM-backed secure boot and reject unsigned OBM thresholds, IUPR denominator definitions or EVP schema datasets | UN R155 [2025/5] CSMS and UN R156 01 series SUMS integrity | SEC P0 | `REQ-PT-SEC-001`; `ECU-SY-HSM`, `ECU-SY-SEC` | `STP-OBM-004`, `ITP-OBM-004` | `UC-OBM-06` |
| `REQ-D1-OBM-SEC-002` | `SWE.2` | NOx, PM/soot, DEF and odometer evidence PDUs shall carry SecOC MAC and freshness; replayed or spoofed frames shall be rejected fail-silent with a security event | Prevents masking OBM `Error` status or forging IUPR accrual | SEC P0 | `REQ-PT-SEC-002`; `ECU-NW-CGW` | `STP-OBM-004`, `ITP-OBM-002` | `UC-OBM-05` |
| `REQ-D1-OBM-SEC-003` | `SWE.2` | EVP reset, OBM calibration writes (`0x2E`), IUPR counter clearing and inducement actuator routines (`0x31`) shall require `0x29` Authentication (preferred) or `0x27` SecurityAccess (legacy) with security-event logging; ISO 14229-1:2026 keeps both services distinct | Protects regulatory data integrity while preserving legacy tool access | SEC P0 | `REQ-PT-SEC-003`; ISO 14229-1:2026 | `ITP-OBM-003`, `UTP-OBM-003` | `UC-OBM-03`, `UC-OBM-06` |
| `REQ-D1-OBM-SEC-004` | `SYS.2` | OBM/EVP OTA activation shall be inhibited while vehicle is not at standstill or engine is running; signature or A/B rollback failure shall preserve IUPR/EVP counters and last known-good calibration | UN R156 01 series safe-state and anti-rollback for RXSWIN-relevant updates | SEC P1 | `REQ-PT-SEC-005`; `ECU-SY-UCM` | `STP-OBM-004` | `UC-OBM-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoCAN / OBD / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-D1-OBM-DIA-001` | `SYS.1` | **G-03 / G-12 legal ownership rule:** `ECU-D1-OBM` on `ECU-PT-ECM`/`PCM` shall be the sole publisher of UN R180 §7.3 OBM status, §7.8 time-resolved NOx/auxiliary OBD-port data, EVP objects and Annex 5 inducement; `ZCU` hosts and `HPC` shall not assert OBM status, MIL, IUPR or OBD-port data | UN R154 §5.10, UN R83 §4.10, UN R180 §7.2/§7.8; D1 `G-03` forbids ZCU actuator drivers owning type-approved diagnostics | QM (legislated) / P0 | `G-03`, `G-12`; `REQ-PT-SCR-DIA-001`; `ECU-PT-SCR` | `ATP-OBM-001`, `STP-OBM-002` | `UC-OBM-01` |
| `REQ-D1-OBM-DIA-002` | `SYS.2` | `ECU-D1-OBM` shall expose OBM status, NOx/PM monitor readiness, IUPR ratio snapshots and EVP data objects **unencrypted** at the standard OBD link connector via `ECU-NW-DIAG` using ISO 15031-5 PIDs and SAE J1979-2 OBDonUDS (`0x19`/`0x22` service mapping) | UN R83 Annex 11 and UN R180 §7.8 prohibit encryption of in-use performance and emissions data | QM (legislated) / P0 | `REQ-PT-DIA-004`; `G-12`; [SAE J1979-2:202604](https://www.sae.org/standards/j1979-2_202604-e-e-diagnostic-test-modes-obdonuds) | `ATP-OBM-003`, `ITP-OBM-003` | `UC-OBM-01`, `UC-OBM-02`, `UC-OBM-03` |
| `REQ-D1-OBM-DIA-003` | `SWE.1` | `ECU-D1-OBM` shall store pending, confirmed and permanent emissions DTCs (`P20EE`, `P204F`, `P2BA9` family *(illustrative)*), freeze frames and distance travelled with MIL activated, with MI activation not averaged over more than 10 driving cycles *(UN R154 Annex C5 §3.5.2)* | UN R154 Annex C5 §3.6.1/§3.6.2 and UN R83 IUPR statistical report | QM (legislated) / P0 | `REQ-ECM-DIA-004`, `REQ-ECM-DIA-005` | `ATP-OBM-003`, `ITP-OBM-003` | `UC-OBM-02`, `UC-OBM-03` |
| `REQ-D1-OBM-DIA-004` | `SWE.2` | UDS service set `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` shall be routed through `ECU-NW-CGW`; diagnostic DID `0xF5A0` OBM status, `0xF5A1` IUPR snapshot and `0xF5A2` EVP digest *(illustrative DID allocation)*; RID `0x0310` OBM self-test *(illustrative)* shall run at standstill with engine off | ISO 14229-1:2026 service separation with actuator and counter interlocks | QM/ASIL-B *(illustrative)* / P1 | `REQ-PT-DIA-004`; `ECU-SY-DCM`, `ECU-NW-DIAG` | `ITP-OBM-003`, `UTP-OBM-003` | `UC-OBM-03`, `UC-OBM-06` |
| `REQ-D1-OBM-DIA-005` | `SWE.1` | Local OBM integrity events (`ObmEvidenceInvalid`, `IuprIntegrityFault`, `EvpDigestMismatch`, `InducementInterlockFault`, `ComplianceOwnershipViolation`) shall be stored in Dem with CRC and exposed via UDS `0x19` without serving as regulated emissions DTC substitutes | Serviceability and tamper evidence for authority audit | QM / P1 | `G-12`; `ECU-SY-DEM` | `ITP-OBM-002`, `UTP-OBM-001` | `UC-OBM-05` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-D1-OBM-CFG-001` | `DOM` / `SYS.1` | `VAR-PSUV-001` and `VAR-CVAN-001` shall instantiate full NOx/PM OBM, IUPR and Annex 5 inducement; `VAR-CEV-001` shall disable NOx/PM OBM and IUPR while keeping applicable EVP energy/battery objects | Variant topology follows [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) | QM (legislated) / P0 | `REQ-PT-CFG-001`..`003`; `ECU-D1-OBM` | `ATP-OBM-001`, `STP-OBM-003` | `UC-OBM-01`, `UC-OBM-03` |
| `REQ-D1-OBM-CFG-002` | `SYS.2` | Signed type-approval dataset shall bind market applicability, OBM monitor list, IUPR denominator definitions, EVP object schema, warning text set and 2,400 km inducement ladder at secure boot | Prevents cross-market or cross-variant compliance drift | QM/SEC P0 | `REQ-PT-CFG-006`; `ECU-SY-HSM` | `STP-OBM-004`, `ITP-OBM-004` | `UC-OBM-06` |
| `REQ-D1-OBM-CFG-003` | `SWE.2` | Variant mismatch between `ECU-D1-OBM` signed dataset and `ECU-PT-ECM` emissions calibration or `ECU-PT-SCR` dosing dataset shall suppress OBM status issuance and log `ComplianceOwnershipViolation` | Single consistent homologation envelope | QM (legislated) / P0 | `REQ-PT-SCR-CFG-003`; `ECU-PT-ECM` | `STP-OBM-003`, `ITP-OBM-002` | `UC-OBM-01` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-D1-OBM-IF-001` | `SWE.2` | Evidence PDUs `Obm_NoxTimeRes_ppm`, `Obm_PmSoot_mgKm`, `Obm_DefDose_gps`, `Obm_Odometer_km`, `Obm_MonitorReady_Bitmap` and `Obm_AuxSignals` shall be carried on PT-CAN FD, IEC 60559 little-endian, with AUTOSAR E2E Profile 4 for > 8-byte extended PDUs or Profile 11 for <= 8-byte PDUs and SecOC MAC/freshness | AUTOSAR profile-by-payload rule and CAN FD evidence authenticity | QM/SEC P0 | `G-03`, `G-12`; `REQ-PT-IF-005`; [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) | `ITP-OBM-001`, `ITP-OBM-002` | `UC-OBM-01`, `UC-OBM-05` |
| `REQ-D1-OBM-IF-002` | `SWE.2` | `ObmStatus_Nox` and `ObmStatus_Pm` shall use the UN R180 §7.3 enum values `Normal`, `Intermediate`, `Error`; `ObmInducementStage`, `DistanceToInducement_km` and `StartPreventionReq` shall be issued to `HPC-COCKPIT` and `ECU-PT-ECM` with E2E and dual-inverted enable for start prevention | Harmonised status vocabulary and safe interlock interface | QM / ASIL-B interface *(illustrative)* / P0 | `G-12`; `ECU-PT-ECM`, `hpc-cockpit.md` | `STP-OBM-001`, `ITP-OBM-004` | `UC-OBM-04` |
| `REQ-D1-OBM-IF-003` | `SYS.2` | No SOME/IP service shall carry OBM status, IUPR counters, EVP objects, warning text or start-prevention signals; SOME/IP permitted only for non-safety offline fleet telemetry mirrors outside the OBD port | `G-11` / `G-15`: Ethernet supervisory only, never in regulatory or powertrain closed loop | ASIL-B / SEC / P0 | `G-11`, `G-15`; `REQ-PT-IF-006` | `STP-OBM-004`, `ITP-OBM-003` | `UC-OBM-01`, `UC-OBM-04` |
| `REQ-D1-OBM-IF-004` | `SWE.2` | OBD-port responses shall be relayed via `ECU-NW-DIAG` unencrypted per ISO 15031-5 and SAE J1979-2 OBDonUDS, while workshop `0x29`/`0x27` authenticated UDS diagnostics and DoIP use `ECU-NW-CGW` | Legal unencrypted read path separated from authenticated write path | QM/SEC P0 | `REQ-PT-DIA-004`; `ECU-NW-DIAG`, `ECU-NW-CGW` | `STP-OBM-002`, `ITP-OBM-003` | `UC-OBM-03` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-D1-OBM-ENV-001` | `HWE` | Host ECM/PCM OBM partition shall satisfy UN R10 EMC and ISO 16750-1:2023 / ISO 16750-2:2023 electrical loads for underhood installation *(standard scope; levels per OEM)* | Underhood EMI and load-dump environment | QM/ASIL-B *(illustrative)* / P0 | `REQ-PT-ENV-002`, `REQ-PT-ENV-003`; `ECU-PT-ECM` | `STP-OBM-003`, `ATP-OBM-003` | `UC-OBM-01`, `UC-OBM-04` |
| `REQ-D1-OBM-ENV-002` | `HWE` | During `PWR-LV-CRITICAL` cold-crank dip and supply undervoltage below 6 V *(illustrative)*, `ECU-D1-OBM` shall inhibit new inducement requests while preserving IUPR and EVP counters in NvM with CRC verification on restore | Prevents counter loss or spurious warning on low supply | QM/ASIL-B *(illustrative)* / P0 | `REQ-PT-ENV-005`; `ECU-EN-EFUSE`, `ECU-EN-PWR` | `STP-OBM-003`, `ITP-OBM-004` | `UC-OBM-02`, `UC-OBM-04` |
| `REQ-D1-OBM-ENV-003` | `HWE` | Host shall meet -40..+125 deg C underhood board ambient class *(illustrative)* and LV 124 load classes with NvM data retention over vehicle lifetime *(assumption)* | Lifetime regulatory evidence must survive thermal cycling | QM / P1 | `REQ-PT-ENV-001`, `REQ-PT-ENV-003` | `STP-OBM-003` | `UC-OBM-02`, `UC-OBM-03` |
| `REQ-D1-OBM-ENV-004` | `HWE` | Incremental OBM standby quiescent contribution shall remain within host ECM SBC budget *(assumption, cf. G-14)* with <= 0.8 W incremental active share *(assumption)* | Fleet parked-energy and ECM thermal budget | QM / P2 | `REQ-PT-ENV-004`; `ECU-PT-ECM` | `ATP-OBM-003`, `STP-OBM-003` | `UC-OBM-03` |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1, ISO 26262 work products). Every development artefact carries `**Status**: Approved` before its paired test plan executes; every `**Implements**:` directive names requirement or design IDs from the immediately preceding development level. Local toolchain references (`spec-kit-v-model` v0.7.2) are plain-code notes only.

| Level | Development ID and artefact | Statement / design constraint | Paired test ID | `**Implements**:` target | Gate |
|---|---|---|---|---|---|
| `DOM` | `DOM-D1-OBM-001` Domain intent | Single legal UN R180 OBM/EVP, UN R83 IUPR, warning and 2,400 km inducement authority on homologated `ECU-PT-ECM`/`PCM`; ZCU/HPC boundary firewall (`G-03`, `G-12`) | `ATP-OBM-001`, `ATP-OBM-003` | `REQ-D1-OBM-FUN-001`, `REQ-D1-OBM-FUN-003`, `REQ-D1-OBM-DIA-001` | **Status**: Approved |
| `SYS.1` | `SYS1-D1-OBM-001` Stakeholder + safety goal | `SG-D1-OBM-001`: no unintended in-motion torque reduction, stall or out-of-state start denial from OBM inducement interface; legal OBM/EVP/IUPR allocated to `ECU-D1-OBM` | `ATP-OBM-002`, `ATP-OBM-003` | `DOM-D1-OBM-001` | **Status**: Approved |
| `HAZ` | `HAZ-D1-OBM-001` HARA / hazard analysis | Unintended start prevention while in motion, spurious torque intervention from corrupted inducement request, false `Normal` status masking NOx/PM exceedance, IUPR counter manipulation, EVP tampering; ASIL-B *(illustrative pending OEM HARA)* on interface, QM legislated on status | `ATP-OBM-002` | `SYS1-D1-OBM-001` | **Status**: Approved |
| `SYS.2` | `SYS2-D1-OBM-001` TSR + allocation | Allocate `SWC-D1-OBM-EVID/STATUS/IUPR/EVP/INDUCE` to `ECU-PT-ECM`/`PCM` partition; E2E/SecOC evidence, standstill interlock, unencrypted OBD path, `0x29`/`0x27` write gate, `G-03`/`G-12` ownership | `STP-OBM-001`, `STP-OBM-002`, `STP-OBM-004` | `SYS1-D1-OBM-001`, `REQ-D1-OBM-SAF-002` | **Status**: Approved |
| `HWE` | `HWE-D1-OBM-001` Hardware requirements | AURIX TC3x/TC4x lockstep ASIL-D host with HSM, MPU-guarded OBM partition, CAN FD, CRC/NvM counters, WdgM/PMIC, underhood UN R10 / ISO 16750 envelope | `STP-OBM-003` | `SYS2-D1-OBM-001`, `REQ-D1-OBM-ENV-001`..`004` | **Status**: Approved |
| `SWE.1` | `SWE1-D1-OBM-001` SSR | E2E/SecOC evidence validation, `Normal`/`Intermediate`/`Error` status maturity, IUPR numerator/denominator and 0.1 floor, EVP object consistency, fail-silent on ambiguity, local Dem integrity events | `ITP-OBM-001`, `ITP-OBM-002` | `SYS2-D1-OBM-001`, `REQ-D1-OBM-SAF-003`, `REQ-D1-OBM-FUN-005` | **Status**: Approved |
| `SWE.2` | `SWE2-D1-OBM-001` SW architecture | 5 AUTOSAR CP R24-11 SWCs on `ECU-PT-ECM`/`PCM`: `SWC-D1-OBM-EVID`, `SWC-D1-OBM-STATUS`, `SWC-D1-OBM-IUPR`, `SWC-D1-OBM-EVP`, `SWC-D1-OBM-INDUCE`; FFI from ASIL-D ECM tasks | `ITP-OBM-003`, `ITP-OBM-004` | `SWE1-D1-OBM-001`, `REQ-D1-OBM-SEC-002` | **Status**: Approved |
| `SWE.3` | `SWE3-D1-OBM-001` Module / detailed design | `ObmEvidence_Run`, `ObmStatus_Run`, `IuprBook_Run`, `EvpObject_Run`, `InduceLadder_Run` with bounded state machines, explicit status enums and standstill interlock | `UTP-OBM-001`, `UTP-OBM-002` | `SWE2-D1-OBM-001`, `REQ-D1-OBM-PERF-003` | **Status**: Approved |
| `SWE.4` | `SWE4-D1-OBM-001` Code-level design | Static allocation, bounded loops, dual-inverted inducement-enable words, CRC/NvM atomic counter commit, E2E return-code check before status use, MISRA C:2025 / CERT C | `UTP-OBM-003` | `SWE3-D1-OBM-001`, `REQ-D1-OBM-SAF-004` | **Status**: Approved |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-OBM-001`..`003` | `DOM-D1-OBM-001`, `SYS1-D1-OBM-001`, `HAZ-D1-OBM-001` | `REQ-D1-OBM-FUN-001`, `REQ-D1-OBM-DIA-001`, `REQ-D1-OBM-DIA-002` | `**Status**: Approved` on `SYS.1` | UN R180/UN R154/UN R83 drive cycles prove sole `ECU-D1-OBM` legal authority; unencrypted NOx/PM OBM status, IUPR >= 0.1 and EVP object set present at OBD port; 2,400 km ladder verified on induced-fault fleet |
| System | `STP-OBM-001`..`004` | `SYS2-D1-OBM-001`, `HWE-D1-OBM-001` | `SYS2-D1-OBM-001`, `HWE-D1-OBM-001`, `REQ-D1-OBM-IF-003`, `REQ-D1-OBM-SAF-002` | `**Status**: Approved` on `HWE` | No in-motion start-prevention assertion under injected interlock fault; SecOC replay dropped; no SOME/IP on OBM or inducement signals; secure boot rejects unsigned dataset |
| Integration | `ITP-OBM-001`..`004` | `SWE1-D1-OBM-001`, `SWE2-D1-OBM-001` | `SWE1-D1-OBM-001`, `SWE2-D1-OBM-001`, `REQ-D1-OBM-SEC-003`, `REQ-D1-OBM-DIA-004` | `**Status**: Approved` on `SWE.2` | E2E P4/P11 faults, IUPR floor, EVP digest, `0x29`/`0x27` access separation, DID `0xF5A0`..`0xF5A2` and standstill RID `0x0310` pass |
| Unit | `UTP-OBM-001`..`003` | `SWE3-D1-OBM-001`, `SWE4-D1-OBM-001` | `SWE3-D1-OBM-001`, `SWE4-D1-OBM-001`, `REQ-D1-OBM-SAF-004` | `**Status**: Approved` on `SWE.3` | MISRA/CERT clean; inverted-enable mismatch or NvM CRC fault blocks status/inducement; 100 percent branch coverage on ASIL-B guards *(illustrative target)* |

```mermaid
flowchart LR
    DOM["DOM D1 OBM 001"] --> S1["SYS1 D1 OBM 001"]
    S1 --> HAZ["HAZ D1 OBM 001"]
    HAZ --> S2["SYS2 D1 OBM 001"]
    S2 --> HWE["HWE D1 OBM 001"]
    S2 --> W1["SWE1 D1 OBM 001"]
    W1 --> W2["SWE2 D1 OBM 001"]
    W2 --> W3["SWE3 D1 OBM 001"]
    W3 --> W4["SWE4 D1 OBM 001"]
    ATP["ATP OBM 001 to 003"] -. verifies .-> S1
    STP["STP OBM 001 to 004"] -. verifies .-> S2
    STP -. verifies .-> HWE
    ITP["ITP OBM 001 to 004"] -. verifies .-> W2
    UTP["UTP OBM 001 to 003"] -. verifies .-> W4
```

### 4.2 SWE.4 MISRA C:2025 / CERT C excerpt — IUPR counter commit and OBM status guard

Illustrative production-shaped excerpt for `SWC-D1-OBM-IUPR` / `SWC-D1-OBM-STATUS`; symbol names are generic and all calibration constants are *(illustrative)* or *(assumption)* pending OEM homologation sign-off.

```c
/* MISRA C:2025 / CERT C oriented: static allocation, no dynamic memory, bounded loops */
#include <stdint.h>
#include <stdbool.h>

#define OBM_IUPR_RATIO_FLOOR_X10 1U          /* UN R83 Annex 11: 0.1 floor */
#define OBM_IUPR_COUNTER_MAX     4000000000U /* saturation bound, illustrative */
#define OBM_INVERTED_ENABLE      0xA55AU     /* dual-inverted storage, illustrative */

typedef enum {
    OBM_STATUS_NORMAL = 0U,
    OBM_STATUS_INTERMEDIATE = 1U,
    OBM_STATUS_ERROR = 2U,
    OBM_STATUS_WITHHELD = 3U                 /* fail-silent on ambiguity */
} ObmStatusType;

typedef struct {
    uint32_t numerator;
    uint32_t denominator;
    uint16_t enable_word;
    uint16_t enable_inverse;
} ObmIuprSlotType;

static ObmIuprSlotType iupr_active;
static ObmIuprSlotType iupr_shadow;

static bool ObmIupr_SlotValid(const ObmIuprSlotType *slot)
{
    return ((slot->enable_word == OBM_INVERTED_ENABLE) &&
            (slot->enable_inverse == (uint16_t)(~OBM_INVERTED_ENABLE)) &&
            (slot->denominator <= OBM_IUPR_COUNTER_MAX) &&
            (slot->numerator <= slot->denominator));
}

static void ObmIupr_CommitShadow(void)
{
    if (ObmIupr_SlotValid(&iupr_shadow)) {
        iupr_active = iupr_shadow; /* bounded struct copy, atomic commit */
    }
}

/* Implements SWE3-D1-OBM-001 / REQ-D1-OBM-FUN-002; never fabricates a ratio */
static bool ObmIupr_Increment(bool monitor_qualified, bool specific_denominator_due)
{
    bool ok = ObmIupr_SlotValid(&iupr_active);
    if (!ok) {
        (void)ObmIupr_ReportIntegrityFault(0xF5A1U); /* IuprIntegrityFault */
        return false;
    }
    iupr_shadow = iupr_active;
    if (specific_denominator_due && (iupr_shadow.denominator < OBM_IUPR_COUNTER_MAX)) {
        iupr_shadow.denominator++;
    }
    if (monitor_qualified && (iupr_shadow.numerator < iupr_shadow.denominator)) {
        iupr_shadow.numerator++;
    }
    /* Keep ratio >= 0.1 floor by denominator capping once 10 * numerator bound reached */
    if ((iupr_shadow.denominator > 0U) &&
        ((iupr_shadow.numerator * 10U) < iupr_shadow.denominator) &&
        (iupr_shadow.numerator == 0U)) {
        iupr_shadow.denominator = 1U;
    }
    iupr_shadow.enable_word = OBM_INVERTED_ENABLE;
    iupr_shadow.enable_inverse = (uint16_t)(~OBM_INVERTED_ENABLE);
    ObmIupr_CommitShadow();
    return true;
}

/* Implements REQ-D1-OBM-FUN-001, REQ-D1-OBM-FUN-005: fail-silent on invalid evidence */
static ObmStatusType ObmStatus_Mature(bool evidence_verified, bool monitor_error,
                                     bool monitor_intermediate)
{
    ObmStatusType result = OBM_STATUS_WITHHELD;
    if (!evidence_verified) {
        result = OBM_STATUS_WITHHELD; /* no false Normal compliance claim */
    } else if (monitor_error) {
        result = OBM_STATUS_ERROR;
    } else if (monitor_intermediate) {
        result = OBM_STATUS_INTERMEDIATE;
    } else {
        result = OBM_STATUS_NORMAL;
    }
    return result;
}
```

---

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    ECM["ECU PT ECM or PCM homologated host for ECU D1 OBM"] -->|"E2E SecOC evidence request"| ZCU["ZCU FR RL RR actuator and sensor relays"]
    ZCU -->|"CAN FD raw NOx PM DEF and EGR evidence"| ECM
    SCR["ECU PT SCR raw NOx and DEF evidence"] -->|"CAN FD E2E P4"| ECM
    EGR["ECU PT EGR and AEX raw evidence"] -->|"CAN FD E2E P11"| ECM
    ECM -->|"OBM status IUPR EVP objects unencrypted"| DIAG["OBD port via ECU NW DIAG"]
    ECM -->|"Warning text and induction stage"| HMI["HPC COCKPIT display only"]
    ECM -->|"Standstill gated start prevention request"| START["ECM start and torque interlock ASIL D"]
    AUTH["Authorised tester and OTA backend"] -->|"UDS 0x29 or 0x27 write gate"| CGW["ECU NW CGW DoCAN and DoIP"]
    CGW -->|"Signed calibration and RXSWIN"| ECM
    HPC["HPC CENTRAL advisory telemetry mirror only"] -. read only .-> ECM
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer on ECU PT ECM or PCM"]
        S1["SWC D1 OBM EVID QM and ASIL B interface"]
        S2["SWC D1 OBM STATUS QM legislated"]
        S3["SWC D1 OBM IUPR QM legislated"]
        S4["SWC D1 OBM EVP QM and SEC"]
        S5["SWC D1 OBM INDUCE ASIL B interface"]
    end
    subgraph RTE["RTE and VFB with E2E Transformer"]
        E2E["E2E P4 and P11"]
        SECOC["SecOC MAC and freshness"]
    end
    subgraph BSW["Basic Software"]
        COM["CAN FD COM and PduR"]
        DEM["Dem and DCM and FiM"]
        NVM["NvM CRC and dual inverted counters"]
        WDGM["WdgM alive and logical"]
    end
    subgraph HW["Homologated ECM Hardware"]
        HSM["HSM secure boot and signature"]
        CANFD["CAN FD transceivers"]
        OBD["Standard OBD link connector path"]
    end
    S1 --> E2E --> COM
    COM --> CANFD
    S2 --> S3
    S2 --> S4
    S3 --> NVM
    S4 --> NVM
    S2 --> S5
    S5 --> DEM
    S4 --> DEM --> OBD
    S1 --> SECOC
    HSM --> SECOC
    HSM --> S4
    WDGM --> S5
```

```mermaid
flowchart LR
    subgraph EVIDENCE["Evidence and power redundancy topology"]
        P1["Primary PT CAN FD evidence from ECM and ZCU relays"]
        P2["Secondary NOx PM raw channel via SCR and AEX"]
        V1["E2E and SecOC verification gate"]
        V2["Independent plausibility and odometer cross check"]
        ST["OBM status and IUPR dual inverted NvM slots"]
        HV["PWR LV CRITICAL and ECM SBC supply monitor"]
        FB["Fail silent status withhold and retention path"]
    end
    P1 --> V1
    P2 --> V2
    V1 --> ST
    V2 --> ST
    HV -->|"undervoltage or reset"| FB
    V1 -->|"MAC or counter fail"| FB
    V2 -->|"plausibility conflict"| FB
    FB --> ST
```

```mermaid
stateDiagram-v2
    [*] --> BOOT_VERIFY
    BOOT_VERIFY --> ACTIVE_MONITOR : signed_dataset_and_hsm_ok
    BOOT_VERIFY --> PASSIVE_SAFE : boot_or_signature_fail
    ACTIVE_MONITOR --> INTERMEDIATE : monitor_intermediate_status
    ACTIVE_MONITOR --> ERROR_STATUS : monitor_error_matured
    INTERMEDIATE --> ERROR_STATUS : error_matured
    INTERMEDIATE --> ACTIVE_MONITOR : status_recovered
    ERROR_STATUS --> WARNING_LADDER : repair_window_elapsed
    WARNING_LADDER --> INDUCEMENT_ARMED : distance_to_inducement_reached
    INDUCEMENT_ARMED --> START_PREVENTION : standstill_validated_and_2400km_exceeded
    START_PREVENTION --> WARNING_LADDER : authenticated_repair_reset
    ACTIVE_MONITOR --> PASSIVE_SAFE : evidence_invalid_or_nvm_crc_fault
    ERROR_STATUS --> PASSIVE_SAFE : status_ambiguity
    PASSIVE_SAFE --> ACTIVE_MONITOR : evidence_restored_and_dataset_ok
    PASSIVE_SAFE --> [*]
```

**Trace:** `REQ-D1-OBM-SAF-001`, `REQ-D1-OBM-DIA-001`..`005`, `REQ-D1-OBM-IF-001`..`004`, `UC-OBM-01`..`06`.

---

## 6. Per-SWC Design (5 SWCs)

### 6.1 `SWC-D1-OBM-EVID` — Time-Resolved NOx/PM Evidence Acquisition and Plausibility

**ASIL:** QM (legislated) with ASIL-B *(illustrative)* interface guards · **Partition:** AUTOSAR CP R24-11 on `ECU-PT-ECM`/`PCM` · **Function:** acquire, authenticate and plausibility-check raw time-resolved emissions evidence from ECM/PCM, `ECU-PT-SCR`, `ECU-PT-EGR`, `ECU-PT-AEX`, `ECU-PT-TC`, `ECU-PT-FUEL` and ZCU relays.

#### Block architecture

```mermaid
flowchart LR
    CAN["CAN FD evidence PDUs P4 and P11"] --> E2E["E2E CRC counter and timeout check"]
    E2E --> SEC["SecOC MAC and freshness check"]
    SEC --> DECODE["Little endian signal decoding"]
    DECODE --> PLAUS["Range slope and odometer plausibility"]
    PLAUS --> BUFFER["Time resolved evidence ring buffer"]
    BUFFER --> PUB["Verified evidence set to STATUS IUPR EVP"]
    E2E -->|"fail"| FAULT["ObmEvidenceInvalid Dem event"]
    SEC -->|"replay"| FAULT
    PLAUS -->|"conflict"| FAULT
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ObmEvidence_Run 100 ms"] --> E2E["E2E CRC and counter valid"]
    E2E -->|no| HOLD["Mark source invalid and withhold status claim"]
    E2E -->|yes| MAC["SecOC MAC and freshness valid"]
    MAC -->|no| HOLD
    MAC -->|yes| RANGE["NOx PM DEF odometer in calibrated range"]
    RANGE -->|no| HOLD
    RANGE -->|yes| SLOPE["Rate of change physically plausible"]
    SLOPE -->|no| HOLD
    SLOPE -->|yes| AGG["Aggregate time resolved evidence set"]
    AGG --> PUB["Publish to STATUS IUPR EVP with timestamp"]
    HOLD --> DEM["Log ObmEvidenceInvalid and notify IDS mirror"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SCR as "ECU PT SCR"
    participant ZCU as "ZCU FR RL RR relays"
    participant RTE as "RTE E2E and SecOC"
    participant EVID as "SWC D1 OBM EVID"
    participant STATUS as "SWC D1 OBM STATUS"
    SCR->>RTE: "Obm_NoxTimeRes_ppm and Obm_DefDose_gps E2E P4"
    ZCU->>RTE: "Obm_PmSoot_mgKm and Obm_AuxSignals E2E P11"
    RTE->>EVID: "Verified PDUs and E2E status"
    alt MAC or plausibility fail
        EVID->>STATUS: "EvidenceWithheld with source PDU ID"
        EVID->>RTE: "ObmEvidenceInvalid Dem event"
    else Evidence valid
        EVID->>STATUS: "Time resolved NOx PM auxiliary frame with timestamp"
        STATUS-->>EVID: "EvidenceAck and monitor family tag"
    end
```

#### State / timing view (100 ms acquisition cage)

```mermaid
stateDiagram-v2
    [*] --> WAIT_FRAME
    WAIT_FRAME --> CHECK_E2E : can_fd_frame_received
    CHECK_E2E --> CHECK_MAC : e2e_ok
    CHECK_E2E --> INVALID : e2e_fail
    CHECK_MAC --> CHECK_PLAUS : mac_fresh_ok
    CHECK_MAC --> INVALID : mac_replay
    CHECK_PLAUS --> VALID : plausibility_ok
    CHECK_PLAUS --> INVALID : plausibility_fail
    VALID --> WAIT_FRAME : evidence_published
    INVALID --> WAIT_FRAME : event_logged
```

| Aspect | Specification |
|---|---|
| Inputs | `Obm_NoxTimeRes_ppm`, `Obm_PmSoot_mgKm`, `Obm_DefDose_gps`, `Obm_Odometer_km`, `Obm_MonitorReady_Bitmap`, `Obm_AuxSignals`, `SupplyVoltage_V`, `E2E_Status`, `SecOC_Status` |
| Outputs | `ObmVerifiedEvidenceSet`, `ObmEvidenceValid`, `ObmEvidenceInvalid`, source PDU diagnostic record |
| Scheduling | 100 ms periodic *(illustrative)*; WCET 1.5 ms *(assumption)*; timeout 3 missed frames / 300 ms *(illustrative)* |
| Calibration | `NoxMaxSlope_ppmPerS`, `OdometerMaxJump_km`, `EvidenceWindow_ms` *(all illustrative)*; evidence PDU profile table from `G-13` |
| Failure modes | CAN FD frame loss, E2E counter wrap, SecOC replay, NOx sensor drift, odometer rollback, ZCU spoofed status |
| DTC / UDS | Local Dem `ObmEvidenceInvalid`; **no regulated OBD DTC or OBM status from ZCU**; DID `0xF5A0` status read only |

### 6.2 `SWC-D1-OBM-STATUS` — UN R180 OBM Status Maturity and Readiness Arbitration

**ASIL:** QM (legislated) · **Partition:** AUTOSAR CP R24-11 on `ECU-PT-ECM`/`PCM` · **Function:** mature `Normal` / `Intermediate` / `Error` OBM status for NOx and PM monitor families per UN R180 §7.3 and arbitrate OBD readiness without ZCU or HPC authority.

#### Block architecture

```mermaid
flowchart LR
    VER["Verified evidence set from EVID"] --> FAM["NOx and PM monitor family split"]
    FAM --> MAT["Monitor maturity and deteriorating trend logic"]
    MAT --> READY["OBD readiness and drive cycle arbiter"]
    READY --> ENUM["UN R180 status enum Normal Intermediate Error"]
    ENUM --> WITHHOLD["Fail silent status withhold gate"]
    WITHHOLD --> PUB["OBM status publication to EVP and INDUCE"]
    SIGN["Signed type approval dataset"] --> MAT
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ObmStatus_Run on evidence or cycle event"] --> VALID["ObmEvidenceValid and dataset signature ok"]
    VALID -->|no| WITHHOLD["Publish OBM_STATUS_WITHHELD and log event"]
    VALID -->|yes| DET["NOx or PM deterioration above threshold"]
    DET -->|yes| ERR["Mature OBM status Error"]
    DET -->|no| INTER["Monitor incomplete or intermediate ratio"]
    INTER -->|yes| MID["Mature OBM status Intermediate"]
    INTER -->|no| NORM["Mature OBM status Normal"]
    ERR --> DEB["Debounce and drive cycle confirmation"]
    MID --> DEB
    NORM --> DEB
    DEB -->|confirmed| OUT["Publish NOx and PM status enum unencrypted at OBD"]
    DEB -->|conflict| WITHHOLD
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant EVID as "SWC D1 OBM EVID"
    participant STATUS as "SWC D1 OBM STATUS"
    participant IUPR as "SWC D1 OBM IUPR"
    participant EVP as "SWC D1 OBM EVP"
    participant DIAG as "ECU NW DIAG OBD port"
    EVID->>STATUS: "ObmVerifiedEvidenceSet and Valid flag"
    STATUS->>IUPR: "Monitor completed and qualification flags"
    IUPR-->>STATUS: "IUPR ratio and counter integrity status"
    alt Counter or evidence integrity fault
        STATUS->>EVP: "ObmStatus Withheld with integrity event"
        STATUS->>DIAG: "No Normal claim status response suppressed"
    else Integrity ok
        STATUS->>EVP: "UN R180 Normal or Intermediate or Error status"
        STATUS->>DIAG: "Unencrypted OBM status via ISO 15031-5 and J1979-2"
    end
```

#### State / timing view (1 s maturity cage)

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> NORMAL : evidence_ok_no_deterioration
    INIT --> INTERMEDIATE : monitor_incomplete
    INIT --> WITHHELD : dataset_or_evidence_invalid
    NORMAL --> INTERMEDIATE : trend_warning
    INTERMEDIATE --> ERROR : confirmed_deterioration
    INTERMEDIATE --> NORMAL : monitor_recovered
    ERROR --> INTERMEDIATE : authenticated_repair_clears_error
    ERROR --> WITHHELD : evidence_conflict
    WITHHELD --> INIT : evidence_restored
```

| Aspect | Specification |
|---|---|
| Inputs | `ObmVerifiedEvidenceSet`, `ObmEvidenceValid`, `IuprIntegrityOk`, `SignedObmDataset`, `DriveCycleCounter` |
| Outputs | `ObmStatus_Nox`, `ObmStatus_Pm`, `ObmStatus_Withheld`, `ObmReadiness_Bitmap`, maturity event |
| Scheduling | 1 s periodic *(illustrative)* plus cycle-boundary event; WCET 2.0 ms *(assumption)* |
| Calibration | NOx/PM deterioration thresholds, intermediate ratio bounds, debounce drive cycles *(all illustrative pending type-approval dataset)* |
| Failure modes | Ambiguous status enum, counter wrap, signed dataset mismatch, ZCU/HPC forged status attempt |
| DTC / UDS | Exposes regulated OBD status and `P20EE`/`P204F`/`P2BA9` family *(illustrative)* owned by `ECU-D1-OBM` on `ECU-PT-ECM`; local `ComplianceOwnershipViolation` on firewall breach |

### 6.3 `SWC-D1-OBM-IUPR` — IUPR Numerator / Denominator Bookkeeping

**ASIL:** QM (legislated) · **Partition:** AUTOSAR CP R24-11 on `ECU-PT-ECM`/`PCM` · **Function:** maintain per-monitor numerator/denominator pairs under UN R83 Annex 11, enforce the 0.1 floor and protect counters with CRC/dual-inverted NvM storage.

#### Block architecture

```mermaid
flowchart LR
    QUAL["Monitor qualification flags from STATUS"] --> DEN["Specific and general denominator evaluator"]
    DEN --> NUM["Numerator increment on valid completion"]
    NUM --> FLOOR["0.1 floor and saturation guard"]
    FLOOR --> SLOT["Dual inverted NvM active and shadow slots"]
    SLOT --> CRC["CRC and read back verification"]
    CRC --> REPORT["IUPR snapshot to EVP and OBD"]
    CRC -->|"CRC fail"| FREEZE["Freeze counters and IuprIntegrityFault"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["IuprBook_Run on drive cycle event"] --> SLOT["Active and shadow slot valid"]
    SLOT -->|no| FREEZE["Freeze counters and log IuprIntegrityFault"]
    SLOT -->|yes| GEN["General denominator conditions met"]
    GEN -->|yes| INC_DEN["Increment specific and general denominator with saturation"]
    GEN -->|no| CHECK_FLOOR["Check ratio floor"]
    INC_DEN --> NUM["Monitor completed and valid"]
    NUM -->|yes| INC_NUM["Increment numerator bounded by denominator"]
    NUM -->|no| CHECK_FLOOR
    INC_NUM --> CHECK_FLOOR
    CHECK_FLOOR -->|"ratio below 0.1 floor"| CAP["Cap denominator to floor bound"]
    CHECK_FLOOR -->|"ratio ok"| COMMIT["Commit shadow with inverted enable and CRC"]
    CAP --> COMMIT
    COMMIT --> VERIFY["Read back matches shadow"]
    VERIFY -->|no| FREEZE
    VERIFY -->|yes| REPORT["Publish IUPR snapshot"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant STATUS as "SWC D1 OBM STATUS"
    participant IUPR as "SWC D1 OBM IUPR"
    participant NVM as "NvM CRC and dual slots"
    participant DIAG as "OBD and UDS reader"
    STATUS->>IUPR: "Monitor completion and denominator qualification"
    IUPR->>NVM: "Read active slot and verify CRC plus inverted enable"
    alt Slot invalid
        IUPR->>STATUS: "IuprIntegrityFault and counters frozen"
        IUPR-->>DIAG: "IUPR status unavailable no fabricated ratio"
    else Slot valid
        IUPR->>NVM: "Write shadow slot with incremented counters and CRC"
        NVM-->>IUPR: "Read back verified"
        IUPR-->>STATUS: "IUPR ratio and integrity ok"
        IUPR-->>DIAG: "Unencrypted IUPR numerator and denominator"
    end
```

#### State / timing view (cycle-boundary task)

```mermaid
stateDiagram-v2
    [*] --> LOAD_SLOT
    LOAD_SLOT --> CRC_CHECK : active_slot_loaded
    CRC_CHECK --> FROZEN : crc_or_inverted_enable_bad
    CRC_CHECK --> EVALUATE : slot_ok
    EVALUATE --> UPDATE_SHADOW : denominator_or_numerator_due
    EVALUATE --> LOAD_SLOT : no_update_due
    UPDATE_SHADOW --> COMMIT : floor_and_saturation_applied
    COMMIT --> FROZEN : readback_mismatch
    COMMIT --> LOAD_SLOT : readback_ok
    FROZEN --> LOAD_SLOT : authenticated_recovery
```

| Aspect | Specification |
|---|---|
| Inputs | `MonitorCompletion`, `GeneralDenominatorConditions`, `SpecificDenominatorConditions`, `IgnitionCycle`, `Odometer_km`, `NvMActiveSlot` |
| Outputs | `IuprNumerator`, `IuprDenominator`, `IuprRatio`, `IuprIntegrityOk`, `IuprIntegrityFault` |
| Scheduling | Cycle-boundary event plus 1 s supervision *(illustrative)*; WCET 1.0 ms *(assumption)*; atomic NvM double-buffer commit |
| Calibration | Per-monitor specific denominator definitions, general denominator enable criteria, saturation cap *(all UN R83 Annex 11 / illustrative)*; 0.1 ratio floor from UN R83 Annex 11 |
| Failure modes | NvM bit flip, counter wrap, unauthorised clear, partial write on undervoltage, denominator inflation attack |
| DTC / UDS | Local Dem `IuprIntegrityFault`; DID `0xF5A1` IUPR snapshot *(illustrative)*; clearing requires `0x29` Authentication or `0x27` SecurityAccess |

### 6.4 `SWC-D1-OBM-EVP` — Environmental Vehicle Passport Data Object Set and OBD Publication

**ASIL:** QM (legislated) + SEC P0 · **Partition:** AUTOSAR CP R24-11 on `ECU-PT-ECM`/`PCM` · **Function:** assemble coherent EVP objects, compute integrity digest, gate writes and serve unencrypted OBD/OBDonUDS read path via `ECU-NW-DIAG`.

#### Block architecture

```mermaid
flowchart LR
    ST["OBM status from STATUS"] --> ASM["EVP object assembler"]
    IU["IUPR snapshot from IUPR"] --> ASM
    DEM["Emissions DTC and freeze frames"] --> ASM
    ODO["Odometer and energy or battery durability objects"] --> ASM
    ASM --> DIG["Integrity digest and monotonic journal"]
    DIG --> READ["Unencrypted OBD and OBDonUDS read path"]
    DIG --> AUTH["0x29 or 0x27 write and reset gate"]
    AUTH -->|"denied"| EVT["Security event and IDS mirror"]
    AUTH -->|"authorised"| ASM
```

#### Decision flowchart

```mermaid
flowchart TD
    START["EvpObject_Run on request or cycle"] --> VER["All source objects consistent and CRC ok"]
    VER -->|no| DENY["Withhold EVP snapshot and log EvpDigestMismatch"]
    VER -->|yes| OP["Request type read or write or reset"]
    OP -->|"read"| UNENC["Serve read only unencrypted on OBD port"]
    OP -->|"write or reset"| AUTH["0x29 Authentication or 0x27 SecurityAccess passed"]
    AUTH -->|no| EVT["Deny request and log security event"]
    AUTH -->|yes| INTER["Standstill and engine off interlock"]
    INTER -->|no| EVT
    INTER -->|yes| UPD["Update journal with signed dataset and digest"]
    UPD --> UNENC
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant OBD as "Authority OBD reader via ECU NW DIAG"
    participant WS as "Workshop tester via ECU NW CGW"
    participant EVP as "SWC D1 OBM EVP"
    participant NVM as "NvM EVP journal"
    OBD->>EVP: "Unencrypted OBM status and EVP object read"
    EVP->>NVM: "Load coherent object set and digest"
    NVM-->>EVP: "Objects and CRC valid"
    EVP-->>OBD: "EVP snapshot with OBM status IUPR and DTC objects"
    WS->>EVP: "0x2E EVP schema or reset request"
    EVP->>WS: "0x29 Authentication challenge or 0x27 seed"
    WS-->>EVP: "Certificate proof or key response"
    alt Authentication passed and standstill
        EVP->>NVM: "Append signed journal entry and recompute digest"
        EVP-->>WS: "Positive response"
    else Authentication failed or vehicle moving
        EVP-->>WS: "Negative response and security event logged"
    end
```

#### State / timing view (event-driven cage)

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> ASSEMBLE : cycle_or_request
    ASSEMBLE --> VERIFY_DIGEST : objects_collected
    VERIFY_DIGEST --> READY : digest_ok
    VERIFY_DIGEST --> WITHHELD : digest_mismatch
    READY --> AUTH_PENDING : write_or_reset_request
    READY --> IDLE : read_response_served
    AUTH_PENDING --> UPDATING : auth_ok_and_standstill
    AUTH_PENDING --> WITHHELD : auth_fail
    UPDATING --> IDLE : journal_committed
    WITHHELD --> IDLE : integrity_restored
```

| Aspect | Specification |
|---|---|
| Inputs | `ObmStatus_Nox/Pm`, `IuprSnapshot`, emissions DTC/freeze frame set, `Odometer_km`, energy/battery-durability objects, `AuthResult`, `StandstillValid` |
| Outputs | `EvpObjectSet`, `EvpDigest`, unencrypted OBD/OBDonUDS response, append-only journal, security events |
| Scheduling | Event-driven plus 1 s digest check *(illustrative)*; WCET 2.5 ms *(assumption)* |
| Calibration | EVP object ID table, journal depth, digest algorithm *(assumption pending type-approval schema)*; read path unencrypted per UN R83/R154/R180 |
| Failure modes | Object set inconsistency, digest mismatch, NvM wear, unauthorised EVP erase, conflicting OBD vs UDS service mapping |
| DTC / UDS | Local Dem `EvpDigestMismatch`; DID `0xF5A2` EVP digest *(illustrative)*; writes gated by `0x29` preferred / `0x27` legacy |

### 6.5 `SWC-D1-OBM-INDUCE` — Driver Warning, 2,400 km Ladder and Start-Prevention Interlock

**ASIL:** B *(illustrative pending OEM HARA)* on the standstill/start-prevention interface; QM (legislated) on Annex 5 warning policy · **Partition:** AUTOSAR CP R24-11 ASIL-B interface partition on `ECU-PT-ECM`/`PCM` · **Function:** escalate driver warnings and request standstill-only start prevention after 2,400 km without repair, with fail-safe against unintended in-motion torque intervention.

#### Block architecture

```mermaid
flowchart LR
    ST["OBM Error status from STATUS"] --> LAD["Distance to inducement and warning ladder"]
    LAD --> MSG["Driver warning stage and text request"]
    MSG --> HMI["HPC COCKPIT display only"]
    LAD --> INTER["Independent standstill and Park Neutral check"]
    INTER --> DUAL["Dual inverted start prevention enable"]
    DUAL --> ECM["ECU PT ECM start interlock"]
    SUP["Supply and WdgM supervision"] --> DUAL
    DUAL -->|"mismatch or moving"| SAFE["No intervention and InducementInterlockFault"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["InduceLadder_Run 100 ms"] --> ERR["OBM status Error confirmed"]
    ERR -->|no| CLEAR["No warning escalation and no start prevention"]
    ERR -->|yes| DIST["Distance since first Error vs ladder threshold"]
    DIST -->|"below warning stage"| WARN1["Issue stage 1 driver warning"]
    DIST -->|"above 2400 km no repair"| ARM["Arm start prevention request"]
    ARM --> SPD["Vehicle speed below threshold and Park or Neutral"]
    SPD -->|no| SAFE["Deny start prevention and log interlock fault"]
    SPD -->|yes| INV["Dual inverted enable words agree and WdgM ok"]
    INV -->|no| SAFE
    INV -->|yes| REQ["Issue StartPreventionReq to ECM with E2E"]
    WARN1 --> OUT["Publish ObmInducementStage to HMI"]
    REQ --> OUT
    CLEAR --> OUT
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant STATUS as "SWC D1 OBM STATUS"
    participant INDUCE as "SWC D1 OBM INDUCE"
    participant VSSD as "ASIL D standstill and speed path"
    participant HMI as "HPC COCKPIT display"
    participant START as "ECU PT ECM start interlock"
    STATUS->>INDUCE: "ObmStatus Error and distance since first Error"
    INDUCE->>HMI: "Escalating driver warning stage and text ID"
    alt 2400 km exceeded and repair not registered
        INDUCE->>VSSD: "Independent standstill validation request"
        VSSD-->>INDUCE: "Speed and gear state with E2E"
        alt Standstill valid and dual inverted enable agrees
            INDUCE->>START: "StartPreventionReq with E2E and inverted enable"
            START-->>INDUCE: "Interlock applied at next start attempt"
        else Moving or enable mismatch
            INDUCE->>START: "No intervention request"
            INDUCE->>INDUCE: "InducementInterlockFault Dem event"
        end
    else Below threshold or repair authenticated
        INDUCE->>HMI: "Warning stage cleared"
    end
```

#### State / timing view (100 ms interlock cage)

```mermaid
stateDiagram-v2
    [*] --> NO_INDUCEMENT
    NO_INDUCEMENT --> WARNING_STAGE : obm_error_matured
    WARNING_STAGE --> LADDER_ESCALATED : distance_threshold_crossed
    WARNING_STAGE --> NO_INDUCEMENT : authenticated_repair
    LADDER_ESCALATED --> ARMED : 2400km_no_repair
    ARMED --> START_PREVENTED : standstill_validated_and_dual_enable_ok
    ARMED --> FAIL_SAFE : motion_detected_or_enable_mismatch
    START_PREVENTED --> NO_INDUCEMENT : authenticated_repair_reset
    FAIL_SAFE --> WARNING_STAGE : interlock_fault_cleared
```

| Aspect | Specification |
|---|---|
| Inputs | `ObmStatus_Nox/Pm`, `Odometer_km`, `DistanceSinceError_km`, `VehicleSpeed_kph`, `TransmissionPosition`, `SupplyVoltage_V`, `WdgM_Status` |
| Outputs | `ObmInducementStage`, `DistanceToInducement_km`, warning text ID to `HPC-COCKPIT`, `StartPreventionReq` to `ECU-PT-ECM`, dual-inverted enable, `InducementInterlockFault` |
| Scheduling | 100 ms interlock cage *(illustrative)*; WCET 1.0 ms *(assumption)*; FTTI 2 s warning *(assumption)*; start prevention evaluated only at standstill >= 1 s *(assumption)* |
| Calibration | Annex 5 warning ladder stages, 2,400 km no-repair start prevention *(UNECE 2026-03-11 press release)*, standstill speed threshold *(illustrative)* |
| Failure modes | Spurious start denial while in motion, HMI display dead, standstill signal stuck-at, dual-inverted enable mismatch, supply dip |
| DTC / UDS | Local Dem `InducementInterlockFault`; UDS `0x19` / `0x31` induced-fault test at standstill with `0x29` Authentication or `0x27` SecurityAccess |

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC / local event | Condition | Detection owner | Safe state | Regulatory / UDS handling |
|---|---|---|---|---|
| `P20EE` SCR NOx conversion below threshold | Downstream NOx above homologated limit after maturity | **`ECU-D1-OBM` on `ECU-PT-ECM`/`PCM` only** using `ECU-PT-SCR` raw evidence | NOx OBM status `Error`; `ECM` torque derate and MIL per UN R154/UN R83; Annex 5 warning/inducement | Unencrypted OBD + time-resolved NOx at standard port; `ECU-PT-SCR` supplies raw evidence only (`G-03`) |
| `P204F` DEF system performance / empty / quality | `DefAvailable` false or DEF quality out of range after maturity | **`ECU-D1-OBM` on `ECU-PT-ECM`/`PCM` only** | Dosing inhibited by `ECU-PT-SCR`; `ECM` MIL/inducement | IUPR and OBDonUDS `0x19` served by `ECU-D1-OBM` |
| `P2BA9` NOx exceedance inducement *(illustrative family)* | Persistent NOx exceedance / DEF depletion | **`ECU-D1-OBM` on `ECU-PT-ECM`/`PCM` only** | 2,400 km ladder to start prevention at standstill *(UNECE press release)* | `ECU-D1-OBM` owns driver warning and harmonised inducement |
| `ObmEvidenceInvalid` (local Dem) | E2E/SecOC failure, stale frame or plausibility conflict for > 300 ms *(illustrative)* | `SWC-D1-OBM-EVID` | Fail-silent: withhold `Normal` claim, retain last authenticated status | UDS `0x19` local Dem; DID `0xF5A0` *(illustrative)* |
| `IuprIntegrityFault` (local Dem) | NvM CRC, dual-inverted enable or read-back mismatch | `SWC-D1-OBM-IUPR` | Freeze counters; never fabricate ratio; deny unauthenticated clear | UDS `0x19`; DID `0xF5A1`; clear only after `0x29`/`0x27` |
| `EvpDigestMismatch` (local Dem) | EVP object set inconsistent with stored integrity digest | `SWC-D1-OBM-EVP` | Withhold EVP snapshot and log security event | UDS `0x19`; DID `0xF5A2`; append-only journal preserved |
| `InducementInterlockFault` (local Dem) | Start-prevention request with speed nonzero, standstill invalid or inverted enable mismatch | `SWC-D1-OBM-INDUCE` | No start-prevention request; no in-motion torque intervention; ASIL-B safe state | UDS `0x19`; RID `0x0310` standstill self-test with `0x29`/`0x27` |
| `ComplianceOwnershipViolation` (local event) | ZCU or HPC attempts to assert OBM status, MIL, IUPR, OBD-port data or inducement | `SWC-D1-OBM-STATUS` / `SWC-D1-OBM-EVP` firewall | Request denied; event mirrored to IDS | Enforces `G-03`, `G-12`, `G-11`, `G-15` |

---

## Reality Cross-Check

1. **G-03 / G-12 — legal ownership boundary and why `ECU-D1-OBM` is a distinct canonical ID.** The D1 web-evidence [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) records that UN R154 §5.10 and UN R83 §4.10 require OBD over the entire vehicle life with unencrypted in-use-performance data, and UN R180 §7.8 adds time-resolved NOx and auxiliary signals at the standard OBD port. [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 1 and §3 anchor UN R180 OBM/EVP to [UNECE press release 2026-03-11](https://unece.org/environment/press/new-un-regulation-will-ensure-lifetime-monitoring-vehicle-pollution), [ECE/TRANS/WP.29/2026/157](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf) §7.3 OBM status `Normal`/`Intermediate`/`Error` and Annex 5 warnings/inducement, and [UN R83 Annex 11](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf) IUPR 0.1 floor. Zone-hosted emissions actuators cannot own type-approved diagnostics, so `ECU-D1-OBM` is instantiated on homologated `ECU-PT-ECM`/`PCM` and `ECU-PT-SCR` / ZCU nodes remain raw-evidence relays only. `REQ-D1-OBM-DIA-001` and `REQ-D1-OBM-FUN-005` enforce that split.
2. **UN R180 EVP and 2,400 km inducement.** The UNECE press release referenced in the discovery audit defines OBM plus the Environmental Vehicle Passport and a 2,400 km no-repair start-prevention limit. Exact Annex 5 stage timing, warning text, EVP object identifiers and per-market applicability are **type-approval authority and OEM programme decisions** *(assumption)*; the dossier treats the 2,400 km figure as sourced from the discovery anchor and marks all ladder debounce, warning latency and stage distances *(illustrative)*.
3. **IUPR and OBDonUDS migration.** [UN R83 Annex 11](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf) supplies the 0.1 in-use-performance floor and numerator/denominator statistical basis; [UN R154 Annex C5](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) §3.5.2 caps MI activation averaging at 10 driving cycles. [SAE J1979-2:202604 OBDonUDS](https://www.sae.org/standards/j1979-2_202604-e-e-diagnostic-test-modes-obdonuds) and [CARB J1979-2 guidance](https://ww2.arb.ca.gov/sae-j1979-2-guidance) describe the 2027 engine model year migration; exact DID/PID mappings (`0xF5A0`..`0xF5A2`, RID `0x0310`) are *(illustrative)* pending the OEM service database.
4. **ISO 14229-1:2026 diagnostic security split.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (Edition 4, June 2026) retains `0x27` SecurityAccess (symmetric seed-key) and `0x29` Authentication (PKI certificate exchange APCE or challenge-response ACR) as distinct services. `REQ-D1-OBM-SEC-003` selects `0x29` preferred with `0x27` fallback for legacy tools, while mandated OBD read-only data stays unencrypted per UN R83/R154/R180.
5. **No SOME/IP in legal OBM or inducement loops and E2E profile selection.** [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) place Signal-to-Service Translation between signal-based CP and SOME/IP AP domains; [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) defines Profile 4 and Profile 11; [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) defines PDU-level SecOC MAC and freshness. `REQ-D1-OBM-IF-003` prohibits SOME/IP for OBM, IUPR, EVP and inducement signals.
6. **Safety, security and OTA baseline.** ASIL-B on the inducement/start interlock interface, 2 s warning FTTI, 100 ms acquisition cage, WCET and FFI figures are *(illustrative)* or *(assumption)* pending OEM HARA/TARA and SEooC-FFI analysis under ISO 26262-9:2018 Clause 5.4.9 / Table 1; ISO 21448:2022 SOTIF is not the primary hazard basis for this QM-legislated function but informs false-negative OBM status detection *(assumption)*. UN R155 [2025/5] and UN R156 01 series (in force 2026-06-04) govern CSMS/SUMS, signed OBM datasets and RXSWIN treatment.
7. **Catalogue deviations and calibration ledger.** `ECU-D1-OBM` is a `DERIVED` Wave B addition absent from the 153-entry [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md); it is allocated to the existing `EDGE-LOCAL` homologated `ECU-PT-ECM`/`PCM` host rather than an invented physical ECU. Open calibration ledger: NOx/PM OBM deterioration thresholds, `Intermediate`/`Error` debounce cycles, IUPR specific/general denominator definitions, EVP object ID set and digest scheme, Annex 5 ladder stage distances and warning text, `StandstillSpeed_kph`, `EvidenceWindow_ms`, `NoxMaxSlope_ppmPerS`, `OdometerMaxJump_km`, and DID `0xF5A0`..`0xF5A2` / RID `0x0310` allocation *(all illustrative or assumption)* require type-approval authority and OEM sign-off before production release.
8. **Live web verification limitation.** Two `websearch` calls and primary-URL fetches for UN R180 OBM/EVP and ISO 14229-1:2026 returned HTTP 429 / 403 during this session; all regulatory figures above are carried from the repository's 2026-12-26 web-verified primary-source corpus ([missing-ecu-discovery.md](../audits/missing-ecu-discovery.md), [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md), `ecu-pt-ecm.md`, `ecu-pt-scr.md`) and the real primary URLs listed below. Direct clause-level re-verification of WP.29/2026/157 Annex 5 and the UNECE press release text remains an open calibration gap.

---

## References

All sources accessed **2026-12-26**:

1. UNECE, Press release: New UN Regulation will ensure lifetime monitoring of vehicle pollution (OBM, EVP, 2,400 km start prevention) — https://unece.org/environment/press/new-un-regulation-will-ensure-lifetime-monitoring-vehicle-pollution (accessed 2026-12-26)
2. UNECE, Proposal for a new UN Regulation No. 180 on OBM, EVP and in-vehicle environmental data (ECE/TRANS/WP.29/2026/37) — https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf (accessed 2026-12-26)
3. UNECE, Proposal for Supplement 1 to UN Regulation No. 180 (OBM) (ECE/TRANS/WP.29/2026/157), §7.3 and Annex 5 — https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf (accessed 2026-12-26)
4. UNECE, UN Regulation No. 83 (R083r5am17e), OBD and Annex 11 IUPR — https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf (accessed 2026-12-26)
5. UNECE, UN Regulation No. 154 [2026/1130], criteria emissions, WLTP and OBD Annex C5 — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202601130 (accessed 2026-12-26); UN R154 Annex C5 — https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf (accessed 2026-12-26)
6. SAE J1979-2:202604 — E/E Diagnostic Test Modes: OBDonUDS — https://www.sae.org/standards/j1979-2_202604-e-e-diagnostic-test-modes-obdonuds (accessed 2026-12-26)
7. California Air Resources Board, Guidance for Engines Using the SAE J1979-2 (OBDonUDS) Protocol — https://ww2.arb.ca.gov/sae-j1979-2-guidance (accessed 2026-12-26)
8. SAE J2012:202509 — Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
9. ISO 15031-6:2015 — Road vehicles — Diagnostic trouble code definitions — https://www.iso.org/standard/66369.html?browse=tc (accessed 2026-12-26)
10. ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer (`0x27` SecurityAccess and `0x29` Authentication) — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
11. ISO 26262-3:2018 — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
12. ISO 26262-4:2018 — Functional safety — Part 4: Product development at the system level — https://www.iso.org/standard/68386.html (accessed 2026-12-26)
13. ISO 26262-9:2018 — Functional safety — Part 9: ASIL-oriented and safety-oriented analyses, Clause 5.4.9 / Table 1 — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
14. ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
15. ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
16. UN Regulation No. 155 [2025/5] — Cybersecurity and Cybersecurity Management System — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng (accessed 2026-12-26)
17. UN Regulation No. 156 01 series — Software Updates and Software Update Management System — https://unece.org/transport/documents/2023/03/standards/un-regulation-no-156-software-updates-and-software-update (accessed 2026-12-26)
18. AUTOSAR CP R24-11 — Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
19. AUTOSAR CP R24-11 — Explanation of Layered Software Architecture — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-26)
20. AUTOSAR FO R24-11 — E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
21. AUTOSAR CP R24-11 — Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
22. UN Regulation No. 10, 07 series amendment 4 (R10r6am4e) — EMC — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
23. ISO 16750-1:2023 and ISO 16750-2:2023 — Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)

