# ECU-SY-SAFE ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-safe.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-safe.md).

# ECU-SY-SAFE — Safety Supervisor / Independent Safety Island Deep Dossier

**Level:** `DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4`  
**Canonical ID:** `ECU-SY-SAFE` · **Domain:** D8 Safety, Cybersecurity, OTA, Diagnostics & Health  
**Branch:** `research/domain-ecu-vmodel-deep-research` · **Date:** 2026-12-26  
**Baseline trace:** [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D8 domain derivation](../domains/08-safety-cyber-ota-diagnostics.md) · [Placement gates G1-G5](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)

All numeric ASIL, FTTI, timing, current, power, temperature, debounce and storage figures below are *(illustrative)* or *(assumption)* unless explicitly attributed to a cited public standard in [References](#references). Symbolic DTC names are placeholders pending OEM diagnostics authority allocation; no numeric OEM DTC is invented. Spec Kit and v-model scaffolding references are plain-code identifiers only, never links to local-only files.

---

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Canonical identity

| Attribute | Canonical value | Source / note |
|---|---|---|
| Canonical ID | `ECU-SY-SAFE` | [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), D8, `DERIVED` |
| Canonical name | Safety Supervisor / Watchdog & Fail-Safe ECU | Same |
| Host | `SAFETY-ISLAND` (independent local safety ECU) | Same |
| SoC class | AURIX TC4x class, ASIL-D lockstep MCU *(illustrative selection from catalogue)* | Same |
| Stack | CAN FD safety channel, direct safe-state I/O, AUTOSAR CP E2E / WdgM / Dem / Dcm | Catalogue + [D8 domain](../domains/08-safety-cyber-ota-diagnostics.md) |
| Safety | ASIL-D *(illustrative pending OEM HARA)* | Catalogue; ISO 26262-9 decomposition per Clause 5 |
| Placement | `EDGE` + `G1` and `G4` | [D8 domain](../domains/08-safety-cyber-ota-diagnostics.md), Section 7 |
| Governing baseline IDs | `DOM-SDV-003`, `DOM-SDV-004`, `SYS1-SDV-002`, `SYS2-SDV-003`, `SF-SDV-001`, `SF-SDV-002`, `SF-SDV-004`, `NFR-SDV-001`, `HWE-SDV-002`, `HWE-SDV-003`, `IF-SDV-001`, `IF-SDV-002`, `SWE2-SDV-001`, `SWE3-SDV-001`, `SWE4-SDV-001`, `SEC-NET-106`, `NET-TOPO-008` | [D8 domain](../domains/08-safety-cyber-ota-diagnostics.md), Section 1 |

### 1.2 Working concept

`ECU-SY-SAFE` is the independent ASIL-D safety plane of the SDV E/E architecture. It is physically and electrically separate from the central HPC, zonal controllers, update orchestration, diagnostic routing and intrusion-detection functions. Its single architectural purpose is to hold the vehicle in, or transition it to, a safe state when any supervised compute or communication element loses integrity, without depending on the switched Ethernet backbone, the hypervisor, or any OTA/diagnostic service.

**Power-on:** an independent supply branch powers the island before the central HPC starts. The bootloader verifies the island image through the local hardware trust anchor; `SWC-SY-FIDIAG` runs bounded power-on self-tests of lockstep compare, dual-inverted safety storage, windowed watchdog and hard-wired output drivers. Only after self-test passes does `SWC-SY-SAFEGATE` release the safe-state inhibit gate and begin accepting supervision frames. Any self-test failure leaves the gate asserted (fail-safe) and latches an evidence record to `ECU-SY-EDR` and `ECU-SY-DEM`.

**Nominal driving:** `SWC-SY-HBMON` receives E2E-protected heartbeats from `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL`, `HPC-ADAS` and safety-critical edge actuators (`ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-CH-BBW`, `ECU-PT-VCU`), together with hardware eFuse trip status, bus-guardian plausibility and program-flow checkpoints. Every reception is checked for length, CRC, sequence counter and DataID using AUTOSAR E2E Profile 4 semantics (Length 16 bit, Counter 16 bit, CRC32 polynomial `0xF4ACFB13`, DataID 32 bit, per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R19-03/FO/AUTOSAR_PRS_E2EProtocol.pdf), accessed 2026-12-26). A failed E2E check never triggers an actuator reaction by itself; it feeds the supervision debounce and safe-default substitution, consistent with the AUTOSAR statement that E2E detects faults and provides status but does not trigger reactions.

**Fault reaction:** on heartbeat timeout, E2E error storm, eFuse trip, program-flow checkpoint violation, lockstep mismatch or internal supply/clock fault, `SWC-SY-MRMARB` (arbitration function of `SWC-SY-SAFEGATE`) arbitrates the safety state using dual-inverted storage and asserts hard-wired safe-state outputs. The outputs request a minimum-risk manoeuvre (MRM) / safe stop through local ASIL-D channels: brake-hold or controlled deceleration via `ECU-CH-ESC` / `ECU-CH-BBW`, steering-centre inhibit via `ECU-CH-EPS`, and HV contactor opening / torque inhibit via `ECU-PT-VCU` and `ECU-PT-HV-JB`. A direct fail-safe telltale pattern is driven to the instrument cluster path when the compositor fails. The latch is sent to `ECU-SY-EDR` for tamper-evident pre-fault capture and to `ECU-SY-DEM` for DTC maturity. Recovery is deliberately not automatic from a latching ASIL-D fault: a reset or authorised workshop clear is required *(assumption)*.

**Update, diagnostic and security boundary:** under ISO 26262-9 Clause 7 (freedom from interference) and dependent failure analysis, `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-DCM`, `ECU-SY-DEM` and `ECU-SY-SEC` may only request a diagnostic lock, a zone quarantine or a supervisor decision. They cannot write the dual-inverted safety state, disable the windowed watchdog or assert an actuator output. Programming sessions preserve safety-relevant fault reporting; `0x85 02` DTC suspension never suppresses safety-plane events.

The vehicle-level safety context is ISO 26262:2018 functional safety (malfunctioning behaviour), complemented by ISO/SAE 21448:2022 SOTIF for hazards arising without a fault (functional insufficiencies such as a supervisor that is fault-free but releases safe-state inhibition in an ODD-exited automated-driving scenario). SOTIF DDT fallback to a minimal risk condition is a vehicle-level responsibility; `ECU-SY-SAFE` provides the independent execution channel for that fallback, not the situational-awareness algorithm.

### 1.3 Placement gate evaluation G1-G5

| Gate | Question (from [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md)) | Assessment for `ECU-SY-SAFE` | Decision |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms / fail-safe actuator loop? | Yes. Hard real-time supervision and safe-state gate must close locally without Ethernet dependency *(illustrative: gate assertion <= 20 ms)*. | **Governing — Edge / SAFETY-ISLAND** |
| `G2` | Regional I/O, LIN/CAN FD, high channel count, local power switching? | Partially: CAN FD supervision frames and eFuse/discrete I/O are terminated locally, but I/O aggregation belongs to `ZCU-*`, not this ECU. | Not governing |
| `G3` | Cross-zone fusion, optimisation, graphics, cloud/PKI, OTA campaign? | No. `ECU-SY-SAFE` deliberately performs no cross-zone optimisation or campaign orchestration; those run on `HPC-CENTRAL`. | Not governing (excluded by FFI) |
| `G4` | Safety redundancy or OEM variant portability required? | Yes. Independent supervisor/backup channel with separate KL30 branch, clock and CAN FD transceiver relative to `HPC-ADAS` and `ZCU-*`; mandatory in all variants. | **Governing — Shared supervisor role** |
| `G5` | Legacy supplier black-box certified ASIL algorithm? | No. The island is an OEM-integrated ASIL-D supervisor, not a certified black-box function; supplier front-end algorithms integrate via secured gateways. | Not governing |

**Result:** `G1 + G4`, `EDGE` / `SAFETY-ISLAND`, consistent with the D8 derivation table. Cross-zone substitution of an ASIL-D actuator loop through the TSN backbone is prohibited because that path is not independent of the fabric.

### 1.4 Host, SoC class, stack

| Layer | Implementation on `ECU-SY-SAFE` | Standard basis / note |
|---|---|---|
| Host / board | Dedicated `SAFETY-ISLAND` ECU with independent KL30 branch, local clock, separate CAN FD transceiver and direct safe-state drivers *(assumption)* | `HWE-SDV-002`, `HWE-SDV-003` |
| MCU | ASIL-D lockstep MCU, AURIX TC4x class *(illustrative from catalogue)*; lockstep compare + program-flow monitor + windowed watchdog | ISO 26262-6:2018 Clause 7.4.12 safety mechanisms, [accessed 2026-12-26](#references) |
| OS / BSW | AUTOSAR CP hard real-time OS, `WdgM` (Alive / Deadline / Logical supervision), `CanIf`/`CanDrv`, `IoHwAb`, `Dio`, `Dem`, `Dcm`, `E2E Library`, CRC library, `SecOC` where configured | [AUTOSAR CP WdgM](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf), [E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26 |
| Middleware / service side | No Adaptive Platform partition on the island; supervised AP hosts run `ara::phm` Platform Health Management + State Management and expose E2E-protected `ara::com` events/methods to the island | [AUTOSAR AP PHM](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf), [AP Platform Design](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf), accessed 2026-12-26 |
| Safety bus | Dedicated ASIL-D CAN FD safety channel with E2E Profile 4 and optional SecOC freshness/MAC *(assumption: SecOC enabled on safety channel per variant)* | `REQ-SY-IF-001`, `REQ-SY-SEC-002` |
| Physical safe-state I/O | Hard-wired dual-inverted enable lines to brake/steer/HV inhibit and fail-safe telltale; galvanically isolated high-side drivers with feedback ADC *(illustrative)* | `HWE-SDV-002` |

### 1.5 Power, thermal and environmental envelope

| Parameter | Envelope / target | Basis |
|---|---|---|
| Supply domain | Independent KL30 branch, redundant feed with OR-ing and undervoltage/overvoltage supervision; remains powered whenever HV or motion is possible | `REQ-SY-ENV-002` |
| Sleep / retained current | `<= 1 mA` *(illustrative, inherited from D8 domain)* | `REQ-SY-ENV-002` |
| Typical / peak power | `1.5 W` nominal, `<= 3.5 W` peak during output-driver assertion and self-test *(illustrative)* | *(illustrative)* |
| Ambient operating range | `-40 degC` to `+85 degC` (under-hood / cabin-adjacent island location *(assumption)*) | ISO 16750 / LV 124 class *(assumption)* |
| Junction temperature | `<= 125 degC` with thermal derate flag to VHM *(illustrative)* | *(illustrative)* |
| EMC / transients | UN R10 EMC; ISO 16750 / LV 124 load-dump, transient and temperature qualification; island stays operational during OTA programming and supply transients | `REQ-SY-ENV-001` |
| FTTI budget | Heartbeat period `20 ms`, three-miss window `<= 60 ms`, gate assertion `<= 20 ms`, total detection-to-safe-state `<= 80 ms` *(illustrative, all pending OEM HARA)* | `REQ-SY-PERF-001`, `NFR-SDV-001` |
| CPU / memory headroom | `<= 45 percent` CPU load, `<= 60 percent` RAM, `<= 70 percent` Flash at end-of-life *(illustrative)* | *(illustrative)* |

### 1.6 Variant applicability

| Variant | `ECU-SY-SAFE` deployment | Supervised channel set *(assumption)* | Notes |
|---|---|---|---|
| `VAR-CEV-001` (compact electric vehicle) | Mandatory, single island | 2 ZCU + `HPC-CENTRAL` + `ECU-CH-ESC` + `ECU-PT-VCU` | Reduced channel count, same ASIL-D gate and E2E Profile 4 |
| `VAR-PSUV-001` (premium SUV / SDV) | Mandatory, dual-channel island supervision of `HPC-ADAS` and `HPC-CENTRAL` | 4 ZCU + 2 HPC + redundant brake/steer/HV | Full G4 independence argument, SecOC on safety channel |
| `VAR-CVAN-001` (commercial van / fleet) | Mandatory, fleet-health emphasis | 2-4 ZCU + `HPC-CENTRAL` + HV inhibit | Uptime and fleet readout emphasis; safety gate identical across variants (`REQ-SY-CFG-001`) |

**Diagram 1 — Vehicle Context and Independent Safety Plane** (traces `DOM-SDV-003`, `SF-SDV-001`, `REQ-SY-SAFE-001`).

```mermaid
flowchart LR
  HPC["HPC-ADAS and HPC-CENTRAL supervised compute"] -->|"E2E P04 heartbeat"| SAFE["ECU-SY-SAFE independent safety island"]
  ZCU["ZCU-FL FR RL RR zone controllers"] -->|"E2E P04 heartbeat and eFuse"| SAFE
  EDGE["ASIL-D edge actuators ESC EPS BBW VCU"] -->|"E2E P04 status"| SAFE
  SAFE -->|"Dual-inverted hard-wired inhibit"| ACT["Safe-state actuators brake steer HV"]
  SAFE -->|"Telltale pattern"| HMI["Instrument cluster fail-safe telltale"]
  SAFE -->|"Latch and pre-fault trigger"| EDR["ECU-SY-EDR write-once evidence"]
  SAFE -->|"Dem event report"| DEM["ECU-SY-DEM DTC maturity"]
  OTA["ECU-SY-OTA and ECU-SY-UCM update plane"] -.->|"Veto request only no actuator path"| SAFE
  DCM["ECU-SY-DCM diagnostic plane"] -.->|"Read-only and auth-gated requests"| SAFE
  SEC["ECU-SY-SEC IDS plane"] -.->|"Quarantine request only"| SAFE
```

**Diagram 2 — Placement Gate Decision G1-G5** (traces `DOM-SDV-003`, `G1`-`G5`).

```mermaid
flowchart TD
  START["ASIL-D supervision and safe-state gate"] --> G1{"G1 hard real-time FTTI under 20 ms"}
  G1 -->|"Yes"| EDGE["Edge ECU SAFETY-ISLAND local actuators"]
  G1 -->|"No"| G2{"G2 regional I/O high channel count"}
  G2 -->|"Yes"| ZONE["ZCU of physical zone"]
  G2 -->|"No"| G3{"G3 cross-zone fusion or OTA or cloud"}
  G3 -->|"Yes"| HPC["HPC partition"]
  G3 -->|"No"| G4{"G4 safety redundancy or variant portability"}
  G4 -->|"Yes"| SHARED["Shared primary plus independent supervisor"]
  G4 -->|"No"| G5{"G5 certified supplier black-box ASIL"}
  G5 -->|"Yes"| DED["Dedicated supplier ECU via secured gateway"]
  G5 -->|"No"| QM["QM integration with hazard review"]
  EDGE --> G4B{"G4 independent power clock and bus required"}
  G4B -->|"Yes"| ISLAND["ECU-SY-SAFE G1 plus G4 final placement"]
  G4B -->|"No"| LOCAL["Local edge controller only"]
```

---

## 2. Use Cases

| Use-case ID | Name | Actor / trigger | Canonical participants | Observable outcome | Trace to baseline |
|---|---|---|---|---|---|
| `UC-SAFE-001` | Island power-on self-test and gate release | KL30 branch energised, reset | `ECU-SY-SAFE`, `ECU-SY-EDR`, `ECU-SY-DEM` | Lockstep compare, dual-inverted state, windowed watchdog and output-driver BIST pass before safe-state inhibit gate releases; failure leaves gate asserted | `UC-SY-001`, `SF-SDV-004`, `HWE-SDV-002` |
| `UC-SAFE-002` | Heartbeat supervision and safe-state inhibit | Periodic zone/HPC heartbeat, eFuse trip | `ECU-SY-SAFE`, `ZCU-*`, `HPC-*`, `ECU-SY-EDR` | E2E-validated heartbeat debounce; on three-miss or plausibility loss asserts hard-wired safe-state gate and latches pre-fault evidence | `UC-SY-002`, `SF-SDV-001`, `REQ-SY-FUN-002` |
| `UC-SAFE-003` | Cross-HPC program-flow and E2E/SecOC plausibility fault detection | AP `ara::phm` checkpoint loss, CRC/counter jump, replayed MAC | `ECU-SY-SAFE`, `HPC-ADAS`, `HPC-CENTRAL`, `ECU-SY-SEC` | Diverse program-flow checkpoint and E2E state machine detect omission, repetition and masquerading; safe-default substitution applied before any control use | `UC-SY-009`, `IF-SDV-001`, `SEC-SDV-002` |
| `UC-SAFE-004` | Safety state arbitration and MRM request | Loss of single zone, HPC or backbone | `ECU-SY-SAFE`, `ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-PT-VCU`, `ECU-PT-HV-JB` | Dual-inverted arbitration selects controlled deceleration, steering-centre inhibit and HV isolation with defined priority and no conflicting dual-drive | `UC-SY-002`, `SF-SDV-002`, `ALG-SDV-002` |
| `UC-SAFE-005` | Boot and OTA safety veto | A/B activation, boot confirmation timeout | `ECU-SY-SAFE`, `ECU-SY-BOOT`, `ECU-SY-UCM`, `ECU-SY-OTA` | Island refuses to release inhibit on unverified slot or heartbeat loss during activation, forcing known-good rollback without workshop intervention | `UC-SY-005`, `UC-SY-006`, `REQ-SY-SAFE-003` |
| `UC-SAFE-006` | Read-only workshop diagnostics and fault-injection self-test | UDS `0x19`/`0x22`/`0x2E` in extended or secured session | `ECU-SY-SAFE`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR` | Authenticated read of DTC/freeze frame/supervision counters; bounded bench-only fault-injection routine gated by `0x29` and standstill; no actuator assertion on denial | `UC-SY-007`, `UC-SY-008`, `REQ-SY-DIAG-001` |
| `UC-SAFE-007` | Limp-home and evidence handover | Confirmed latching safety fault while vehicle is mobile | `ECU-SY-SAFE`, `ECU-SY-EDR`, `ECU-SY-VHM`, `ECU-SY-DCM` | Controlled limp-home state held until authorised reset; write-once snapshot timestamped via `StbM` and exposed read-only in secured session | `UC-SY-003`, `UC-SY-012`, `SF-SDV-003` |

---

## 3. Mandatory Requirement Catalogue (8 Types, 24 Rows)

Requirement IDs follow the Spec Kit `REQ` namespace. Every numeric threshold is *(illustrative)* or *(assumption)* except protocol field widths attributed to AUTOSAR Profile 4.

### 3.1 Functional Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SAFE-FUN-001` | `ECU-SY-SAFE` shall supervise zone/HPC heartbeats, eFuse status and bus-guardian plausibility, and on timeout or plausibility loss shall assert an independent safe-state gate through hard-wired outputs. | `SYS.1` / `ECU-SY-SAFE` · `REQ-SY-FUN-002`, `SF-SDV-001` | ASIL-D · P1 | `ATP-SAFE-002`, fault-injection bench with independent power domain | `UC-SAFE-002` |
| `REQ-SAFE-FUN-002` | `ECU-SY-SAFE` shall verify safety-relevant CAN FD PDUs with E2E Profile 4 length, CRC, counter and DataID checks and substitute safe defaults before any supervised signal is used for arbitration. | `SWE.1` / `ECU-SY-SAFE` · `REQ-SY-IF-001`, `IF-SDV-001` | ASIL-D · P1 | `ITP-SAFE-002`, E2E CRC/counter/DataID fault injection | `UC-SAFE-003` |
| `REQ-SAFE-FUN-003` | `ECU-SY-SAFE` shall execute bounded power-on self-test of lockstep compare, dual-inverted safety storage, windowed watchdog and hard-wired output drivers, releasing the inhibit gate only when all checks pass. | `HWE` / `SWE.1` · `REQ-SY-SAFE-002`, `HWE-SDV-002` | ASIL-D · P1 | `ATP-SAFE-001`, reset/BIST bench with injected BIST fault | `UC-SAFE-001` |

### 3.2 Performance / Timing Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SAFE-PERF-001` | `ECU-SY-SAFE` shall detect heartbeat loss and assert the safe-state gate within the OEM HARA FTTI *(illustrative: heartbeat 20 ms, three-miss window <= 60 ms, gate assertion <= 20 ms, end-to-end <= 80 ms)*. | `SYS.2` · `REQ-SY-PERF-001`, `NFR-SDV-001` | ASIL-D · P1 | `ATP-SAFE-002`, WCET analysis plus timing fault injection | `UC-SAFE-002`, `UC-SAFE-004` |
| `REQ-SAFE-PERF-002` | The supervision runnable `Supervise_Run` shall execute every `10 ms` with WCET `<= 3 ms` and jitter `<= 0.5 ms` *(illustrative)*; the hard-wired gate reaction path shall run in interrupt context with reaction `<= 1 ms` *(illustrative)*. | `SWE.2` · `NFR-SDV-001` | ASIL-D · P1 | `ITP-SAFE-003`, trace probe and scheduler load test | `UC-SAFE-002` |
| `REQ-SAFE-PERF-003` | Diagnostic responses on the island shall meet UDS P2 `<= 50 ms` and P2* `<= 5000 ms` after NRC `0x78` *(illustrative)* without increasing supervision task jitter beyond the calibrated bound. | `SWE.1` · `REQ-SY-PERF-003`, `IF-SDV-003` | ASIL-B / SEC · P2 | `ATP-SAFE-006`, tester timing trace under load | `UC-SAFE-006` |

### 3.3 Safety Requirements (ISO 26262)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SAFE-SAFE-001` | Safety Goal: the vehicle shall maintain the ability to perform a safe stop and MRM under single-zone, single-HPC or single-backbone loss through an independent safety plane; decomposed requirements may use ISO 26262-9 Table 1 schemes only with sufficient independence and closed dependent failure analysis. | `SYS.1` · `REQ-SY-SAFE-001`, `SF-SDV-001`, `SYS1-SDV-002` | ASIL-D · P1 | `ATP-SAFE-002`, `HAZ-SAFE-001`, FTA / FMEDA / DFA | `UC-SAFE-002`, `UC-SAFE-004` |
| `REQ-SAFE-SAFE-002` | Technical Safety Requirement: `ECU-SY-SAFE` shall use independent supply and clock, lockstep or program-flow monitoring, dual-inverted safety state and a windowed watchdog to detect internal random faults within FTTI. | `SYS.2` / `HWE` · `REQ-SY-SAFE-002`, `SF-SDV-004` | ASIL-D · P1 | `ITP-SAFE-001`, silicon fault injection | `UC-SAFE-001`, `UC-SAFE-002` |
| `REQ-SAFE-SAFE-003` | Freedom from interference: update, diagnostic and security elements shall not assert actuator outputs or modify dual-inverted safety state; shared power, clock, CAN FD, reset and key material shall be covered by dependent failure analysis. | `DOM` / `SYS.2` · `REQ-SY-SAFE-004`, `SEC-NET-106`, `HWE-SDV-003` | ASIL-B(D) · P1 | `ATP-SAFE-005`, `STP-SAFE-003`, DFA review | `UC-SAFE-005`, `UC-SAFE-006` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SAFE-SEC-001` | Safety-plane E2E frames shall additionally carry SecOC freshness/MAC where configured *(assumption: enabled in `VAR-PSUV-001`)*; private keys remain inside local HSM isolated keystores and are never exported. | `SYS.2` · `REQ-SY-SEC-002`, `SEC-SDV-002` | SEC · P1 | `ITP-SAFE-002`, spoof/replay/flood penetration test | `UC-SAFE-003` |
| `REQ-SAFE-SEC-002` | Any privileged diagnostic access to `ECU-SY-SAFE` shall require UDS `0x29` Authentication and standstill/voltage gates; denial shall return NRC `0x33`/`0x34` and shall not alter safety state or trigger actuator routines. | `SWE.1` · `REQ-SY-DIAG-001`, `SEC-SDV-003` | ASIL-B / SEC · P1 | `ATP-SAFE-006`, negative UDS suite | `UC-SAFE-006` |
| `REQ-SAFE-SEC-003` | A supervisor latch, self-test failure or tampered safety configuration shall generate a timestamped security/safety event with sync status for `ECU-SY-EDR` and `ECU-SY-SOC` upload; safety reaction shall not depend on upload success. | `DOM` / `SYS.2` · `REQ-SY-SEC-004`, `SEC-SDV-003` | ASIL-D / SEC · P1 | `ATP-SAFE-007`, link-loss and evidence check | `UC-SAFE-007` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP / DTC / DID / RID)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SAFE-DIAG-001` | `ECU-SY-SAFE` shall support UDS `0x10` session handling, `0x19` read DTC/freeze-frame, `0x22` read DID for supervision counters and calibration CRC, and `0x31` RoutineControl only for bounded read-only or bench-gated self-tests. | `SWE.1` · `REQ-SY-DIAG-001`, `IF-SDV-003` | ASIL-B · P1 | `ATP-SAFE-006`, UDS conformance test | `UC-SAFE-006` |
| `REQ-SAFE-DIAG-002` | Safety-relevant DTCs shall mature through debounce with freeze-frame snapshot of supply voltage, temperature, heartbeat source and dual-inverted state; lost upstream frames shall be reported as generic `U0140-87` (FTB `0x87`) rather than attributed to an absent ECU. | `SWE.1` · `REQ-SY-DIAG-004`, `SWE3-SDV-001` | ASIL-D · P1 | `ATP-SAFE-007`, dem maturity and freeze-frame probe | `UC-SAFE-002`, `UC-SAFE-007` |
| `REQ-SAFE-DIAG-003` | Programming-session DTC suspension (`0x85 02`) on any host shall never suppress `ECU-SY-SAFE` safety events; restoration (`0x85 01`) shall be verified on commit or rollback. | `SWE.1` · `REQ-SY-DIAG-003`, `ALG-SDV-004` | ASIL-B · P1 | `ATP-SAFE-005`, campaign session-state check | `UC-SAFE-005` |

### 3.6 Configuration / Variant Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SAFE-CFG-001` | `ECU-SY-SAFE` shall be present in `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`; supervised channel count, heartbeat period and SecOC enablement shall be variant-coded from a signed configuration record. | `DOM` · `REQ-SY-CFG-001` | ASIL-D · P1 | `ATP-SAFE-008`, variant configuration audit | `UC-SAFE-001`..`007` |
| `REQ-SAFE-CFG-002` | All calibration constants (heartbeat period, miss limit, FTTI budget, limp-home ramp, DID/RID mapping) shall be CRC-protected and checked at boot with last-known-good fallback on CRC fault. | `SYS.2` · `REQ-SY-CFG-004` | ASIL-D · P1 | `ATP-SAFE-008`, NVM CRC corruption test | `UC-SAFE-006` |
| `REQ-SAFE-CFG-003` | The island shall reject any A/B activation whose signed compatibility record, RXSWIN or variant coding does not match the vehicle identity, and shall keep the safe-state inhibit asserted until a confirmed good boot. | `SYS.2` · `REQ-SY-CFG-002`, `REQ-SY-CFG-003` | ASIL-B(D) · P1 | `ATP-SAFE-005`, cross-variant image rejection | `UC-SAFE-005` |

### 3.7 Interface Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SAFE-IF-001` | Safety-plane heartbeat and safe-state status shall be carried on CAN FD with AUTOSAR E2E Profile 4 (Length 16 bit, Counter 16 bit, CRC32 `0xF4ACFB13`, DataID 32 bit) and, where configured, SecOC MAC/freshness; DataIDs shall be globally unique. | `SYS.2` · `REQ-SY-IF-001`, `IF-SDV-001`, `IF-SDV-002` | ASIL-D · P1 | `ITP-SAFE-002`, bus fault injector | `UC-SAFE-002`, `UC-SAFE-003` |
| `REQ-SAFE-IF-002` | `ECU-SY-SAFE` shall publish supervision status to `HPC-CENTRAL` over SOME/IP/DDS with E2E protection *(assumption: status channel is QM/ASIL-B(D), never the safe-state actuation path)* and accept only read/veto requests from update and diagnostic planes. | `SYS.2` · `REQ-SY-IF-002`, `NET-TOPO-008` | ASIL-B(D) · P2 | `ITP-SAFE-004`, SOA interface conformance and FFI probe | `UC-SAFE-005` |
| `REQ-SAFE-IF-003` | Direct safe-state outputs shall be dual-inverted (active-low inhibit and independent enable), with ADC readback of driver output and discrete eFuse/contactor feedback; signal units, byte order and E2E offsets shall be fixed in the signal matrix. | `HWE` / `SWE.2` · `HWE-SDV-002`, `IF-SDV-001` | ASIL-D · P1 | `ITP-SAFE-001`, output readback fault injection | `UC-SAFE-004` |

### 3.8 Environmental / EMC / Thermal / Power Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SAFE-ENV-001` | The island hardware shall meet UN R10 EMC and ISO 16750 / LV 124 load-dump, transient and temperature requirements, remaining operational during OTA programming and transient supply disturbances. | `HWE` · `REQ-SY-ENV-001`, `HWE-SDV-002` | ASIL-D · P1 | `ATP-SAFE-002`, EMC and environmental qualification | `UC-SAFE-002`, `UC-SAFE-005` |
| `REQ-SAFE-ENV-002` | `ECU-SY-SAFE` shall use an independent supply domain with retained sleep current `<= 1 mA` *(illustrative)* and shall remain powered whenever HV or motion is possible. | `HWE` · `REQ-SY-ENV-002` | ASIL-D · P1 | `ATP-SAFE-001`, sleep-current and power-isolation test | `UC-SAFE-001`, `UC-SAFE-007` |
| `REQ-SAFE-ENV-003` | During island self-test and gate assertion, peak power `<= 3.5 W` *(illustrative)* and junction temperature `<= 125 degC` *(illustrative)* shall be maintained without thermal throttling of the safety path; NVM latch writes shall survive power loss via CRC-checked atomic updates. | `HWE` · `REQ-SY-ENV-004` | ASIL-D · P1 | `ITP-SAFE-005`, power-cut during NVM write and thermal chamber | `UC-SAFE-007` |

---

## 4. V-Model Chain (DOM to SWE.4) with Paired Verification Artifacts

### 4.1 Level chain

| Level | Development artifact | Paired test artifact | Normative statement | ASIL / Focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-SAFE-DOM-001` | `ATP-SAFE-008` | Vehicle-level regulatory and OEM policy scope: ISO 26262, ISO 21448 SOTIF, ISO/SAE 21434, UN R155 [2025/5], UN R156 (+ 01 series) and placement gates G1-G5. | ASIL-D / SEC | `DOM-SDV-003`, `DOM-SDV-004` | **Status**: Approved |
| `SYS.1` | `SYS-SAFE-001` | `STP-SAFE-001` | Safety Goal and cybersecurity goal: maintain safe stop and MRM under single-zone, single-HPC or backbone loss; prevent unauthorised safety-state modification. | ASIL-D / SEC | `REQ-SAFE-SAFE-001`, `SYS1-SDV-002` | **Status**: Approved |
| `HAZ` | `HAZ-SAFE-001` | `STP-SAFE-002` | HARA / TARA / SOTIF joint analysis: loss of supervision, common-cause power/clock loss, functional insufficiency in MRM timing, spoofed heartbeat; ASIL allocation and DFA scope. | ASIL-D / SEC | `SF-SDV-001`..`004`, `REQ-SAFE-SAFE-003` | **Status**: Approved |
| `SYS.2` | `SYS-SAFE-002` | `STP-SAFE-003` | Allocation of TSR, FTTI, E2E/SecOC protection, independent supply/clock, safe-state I/O and FFI boundary to `ECU-SY-SAFE` and peer elements. | ASIL-D / SEC | `REQ-SAFE-SAFE-002`, `REQ-SAFE-IF-001`, `SYS2-SDV-003` | **Status**: Approved |
| `HWE` | `ARCH-SAFE-HWE-001` | `ITP-SAFE-001` | Independent KL30 branch and clock, lockstep MCU, windowed watchdog, dual-inverted output drivers with readback, isolated CAN FD transceiver, tamper-evident storage interface. | ASIL-D | `HWE-SDV-002`, `HWE-SDV-003`, `REQ-SAFE-ENV-001` | **Status**: Approved |
| `SWE.1` | `REQ-SAFE-SWE-001` | `ITP-SAFE-002` | Software safety requirements: E2E check, heartbeat debounce, program-flow checkpoints, dual-inverted safety state, limp-home arbitration, UDS/Dem/EDR contracts. | ASIL-D / ASIL-B / SEC | `REQ-SAFE-FUN-001`..`003`, `REQ-SAFE-DIAG-001`..`003` | **Status**: Approved |
| `SWE.2` | `ARCH-SAFE-SWC-001` | `ITP-SAFE-003` | SWC partitioning into `SWC-SY-HBMON`, `SWC-SY-SAFEGATE`, `SWC-SY-FIDIAG`; AUTOSAR CP RTE/VFB ports, runnable scheduling, interrupt safety path, isolation boundary. | ASIL-D / SEC | `SWE2-SDV-001`, `REQ-SAFE-IF-002` | **Status**: Approved |
| `SWE.3` | `MOD-SAFE-001` | `UTP-SAFE-001` | Module/detailed design: E2E state machine, debounce counters, arbitration priority table, dual-inverted storage writer, bounded fault-injection sequencer, DTC/UDS contract. | ASIL-D | `SWE3-SDV-001`, `REQ-SAFE-SAFE-003` | **Status**: Approved |
| `SWE.4` | `MOD-SAFE-002` | `UTP-SAFE-002` | Code-level design and unit verification: static allocation, bounded loops, explicit initialisation, MISRA C:2025 / CERT C guards, defensive dual-inverted enable check. | ASIL-D | `SWE4-SDV-001`, `REQ-SAFE-ENV-003` | **Status**: Approved |

### 4.2 Paired ATP / STP / ITP / UTP verification specifications

| Test ID | Level | Paired dev ID | Objective | Pass criteria | Method / fixture | Status |
|---|---|---|---|---|---|---|
| `ATP-SAFE-001` | Acceptance | `REQ-SAFE-FUN-003`, `REQ-SAFE-ENV-002` | Power-on BIST and retained supply | All BIST pass before gate release; BIST fault leaves gate asserted; sleep current within budget *(illustrative: <= 1 mA)* | Independent-supply reset bench | **Status**: Approved |
| `ATP-SAFE-002` | Acceptance | `REQ-SAFE-FUN-001`, `REQ-SAFE-PERF-001`, `REQ-SAFE-ENV-001` | FTTI under heartbeat loss, eFuse trip, supply transient | Gate asserted within `<= 80 ms` *(illustrative)*; immunity to load-dump and EMC disturbance | Fault-injection HIL with independent power monitor | **Status**: Approved |
| `ATP-SAFE-003` | Acceptance | `REQ-SAFE-SAFE-001` | Single-zone, single-HPC and backbone-loss safe stop | MRM executed through local hard-wired path in every loss case | Full-vehicle HIL / SIL | **Status**: Approved |
| `ATP-SAFE-004` | Acceptance | `REQ-SAFE-SEC-001` | Spoof, replay and MAC-flood resilience | Forged or replayed heartbeat rejected; safe-state path unaffected by IDS countermeasure traffic | Bus traffic generator | **Status**: Approved |
| `ATP-SAFE-005` | Acceptance | `REQ-SAFE-SAFE-003`, `REQ-SAFE-CFG-003`, `REQ-SAFE-DIAG-003` | FFI and OTA veto | Diagnostic/update/security fault cannot alter safety state; safety events survive `0x85 02` on peers; cross-variant activation blocked | Integrated OTA + diagnostic bench | **Status**: Approved |
| `ATP-SAFE-006` | Acceptance | `REQ-SAFE-SEC-002`, `REQ-SAFE-DIAG-001`, `REQ-SAFE-PERF-003` | Authenticated read-only diagnostics and timing | `0x29` required for privileged access; NRC `0x33`/`0x34` on denial; P2/P2* met; no actuator assertion | UDS conformance tester | **Status**: Approved |
| `ATP-SAFE-007` | Acceptance | `REQ-SAFE-SEC-003`, `REQ-SAFE-DIAG-002` | Evidence integrity and generic lost-frame DTC | EDR write-once CRC valid; freeze frame complete; `U0140-87` used for upstream loss | Secured-session readout and storage probe | **Status**: Approved |
| `ATP-SAFE-008` | Acceptance | `REQ-SAFE-CFG-001`, `REQ-SAFE-CFG-002` | Variant matrix and calibration fallback | Signed variant config applied per `VAR-*`; CRC-corrupt calibration falls back to last known good | Variant matrix + NVM corruption bench | **Status**: Approved |
| `STP-SAFE-001` | System | `SYS-SAFE-001` | Vehicle safety and security goals | Independent plane holds safe state during all single-point compute losses; external surfaces blocked | Vehicle HIL / SIL | **Status**: Approved |
| `STP-SAFE-002` | System | `HAZ-SAFE-001` | HARA / TARA / SOTIF consistency and DFA closure | Every ASIL-D hazard has TSR, SSR and closed independence argument; SOTIF triggering conditions covered | Traceability and DFA review | **Status**: Approved |
| `STP-SAFE-003` | System | `SYS-SAFE-002` | Cross-ECU allocation and FFI | Shared power/clock/bus/key coupling analysed; no update path to actuator outputs | Integrated power and network fault bench | **Status**: Approved |
| `ITP-SAFE-001` | Integration | `ARCH-SAFE-HWE-001`, `REQ-SAFE-IF-003` | Island hardware mechanisms and readback | Lockstep mismatch, watchdog expiry and dual-inverted output mismatch detected within FTTI | Board-level silicon fault injection | **Status**: Approved |
| `ITP-SAFE-002` | Integration | `REQ-SAFE-SWE-001`, `REQ-SAFE-IF-001`, `REQ-SAFE-SEC-001` | E2E Profile 4 plus SecOC interaction | CRC, counter, DataID, length and freshness checks independently enforced; safe-default substitution observed | CAN FD fault injector | **Status**: Approved |
| `ITP-SAFE-003` | Integration | `ARCH-SAFE-SWC-001`, `REQ-SAFE-PERF-002` | SWC scheduling and RTE/VFB wiring | `10 ms` supervision period, WCET and jitter bounds met; interrupt gate path `<= 1 ms` *(illustrative)* | Trace probe and scheduler stress rig | **Status**: Approved |
| `ITP-SAFE-004` | Integration | `REQ-SAFE-IF-002` | SOME/IP status and veto interface | Status publication E2E-protected; veto request accepted without actuator write privilege | SOA integration bench | **Status**: Approved |
| `ITP-SAFE-005` | Integration | `REQ-SAFE-ENV-003` | Atomic NVM latch and power-loss integrity | DTC, EDR trigger and calibration CRC valid after interrupted write | Power-cut integration rig | **Status**: Approved |
| `UTP-SAFE-001` | Unit | `MOD-SAFE-001` | Module contracts and defensive guards | Debounce, E2E status mapping, dual-inverted writer and bounded fault-injection sequencer match spec | C unit test harness | **Status**: Approved |
| `UTP-SAFE-002` | Unit | `MOD-SAFE-002` | Code-level rules and boundary coverage | No dynamic allocation, bounded loops, explicit init, static analysis clean; branch coverage `(assumption: 100 percent MC/DC for ASIL-D units)` | Static analysis + unit tests | **Status**: Approved |

### 4.3 Status gates, Implements-directive guard and traceability

1. `**Status**: Approved` on every `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` artifact is the promotion gate between V-Model levels; draft artifacts cannot be traced as closed.
2. `Implements`-directive guard: a lower-level artifact may claim `Implements: <parent-ID>` only when the parent is `Approved`, the derived ID appears in the bidirectional traceability matrix, and the paired test artifact has a recorded pass criterion. Direct jumps from `DOM`/`SYS.1` to `MOD` without `SYS.2`/`SWE.1`/`SWE.2` are rejected.
3. Safety/security co-sign-off: `HAZ-SAFE-001`, `ATP-SAFE-002` and `ATP-SAFE-005` require joint functional-safety and CSMS/TARA approval because of the freedom-from-interference invariant.

| Use case | REQ | ATP | SYS / HAZ | STP | ARCH | ITP | MOD | UTP |
|---|---|---|---|---|---|---|---|---|
| `UC-SAFE-001` | `REQ-SAFE-FUN-003`, `REQ-SAFE-ENV-002` | `ATP-SAFE-001` | `SYS-SAFE-002`, `HAZ-SAFE-001` | `STP-SAFE-002` | `ARCH-SAFE-HWE-001` | `ITP-SAFE-001` | `MOD-SAFE-001`, `MOD-SAFE-002` | `UTP-SAFE-001`, `UTP-SAFE-002` |
| `UC-SAFE-002`/`004` | `REQ-SAFE-FUN-001`, `REQ-SAFE-PERF-001` | `ATP-SAFE-002`, `ATP-SAFE-003` | `SYS-SAFE-001`, `SYS-SAFE-002` | `STP-SAFE-001`, `STP-SAFE-003` | `ARCH-SAFE-HWE-001`, `ARCH-SAFE-SWC-001` | `ITP-SAFE-001`, `ITP-SAFE-003` | `MOD-SAFE-001` | `UTP-SAFE-001` |
| `UC-SAFE-003` | `REQ-SAFE-FUN-002`, `REQ-SAFE-SEC-001` | `ATP-SAFE-004` | `SYS-SAFE-002`, `HAZ-SAFE-001` | `STP-SAFE-003` | `ARCH-SAFE-SWC-001` | `ITP-SAFE-002` | `MOD-SAFE-001` | `UTP-SAFE-001` |
| `UC-SAFE-005` | `REQ-SAFE-SAFE-003`, `REQ-SAFE-CFG-003` | `ATP-SAFE-005` | `SYS-SAFE-002`, `HAZ-SAFE-001` | `STP-SAFE-003` | `ARCH-SAFE-SWC-001` | `ITP-SAFE-004`, `ITP-SAFE-005` | `MOD-SAFE-001` | `UTP-SAFE-001` |
| `UC-SAFE-006`/`007` | `REQ-SAFE-DIAG-001`..`003`, `REQ-SAFE-CFG-002` | `ATP-SAFE-006`..`008` | `SYS-SAFE-002` | `STP-SAFE-003` | `ARCH-SAFE-SWC-001` | `ITP-SAFE-005` | `MOD-SAFE-002` | `UTP-SAFE-002` |

**Diagram 3 — V-Model Chain and Paired Test Gates** (traces Section 4.1).

```mermaid
flowchart LR
  DOM["DOM REQ-SAFE-DOM-001"] -->|"ATP-SAFE-008"| S1["SYS.1 SYS-SAFE-001"]
  S1 -->|"STP-SAFE-001"| HAZ["HAZ HAZ-SAFE-001"]
  HAZ -->|"STP-SAFE-002"| S2["SYS.2 SYS-SAFE-002"]
  S2 -->|"STP-SAFE-003"| HWE["HWE ARCH-SAFE-HWE-001"]
  HWE -->|"ITP-SAFE-001"| SW1["SWE.1 REQ-SAFE-SWE-001"]
  SW1 -->|"ITP-SAFE-002"| SW2["SWE.2 ARCH-SAFE-SWC-001"]
  SW2 -->|"ITP-SAFE-003"| SW3["SWE.3 MOD-SAFE-001"]
  SW3 -->|"UTP-SAFE-001"| SW4["SWE.4 MOD-SAFE-002"]
  SW4 -->|"UTP-SAFE-002"| REL["Approved release gate"]
```

---

## 5. Software Architecture and SWC Partitioning (SWE.2)

| SWC ID | Dossier role | Domain trace | Primary runnable / trigger | ASIL / SEC |
|---|---|---|---|---|
| `SWC-SY-HBMON` | Cross-HPC Health & E2E/Program-Flow Monitoring | `SWC-SY-HBMON` in D8 domain + `SWC-SY-SIGE2E` E2E checks | `Supervise_Run` cyclic `10 ms` *(illustrative)* + `E2ECheck_Run` on PDU reception | ASIL-D |
| `SWC-SY-SAFEGATE` | Safety State Arbitration & Minimum-Risk Manoeuvre Request | `SWC-SY-SAFEGATE` in D8 domain | `SafeStateOut_Run` on arbitration trip + `GateBIST_Run` at startup | ASIL-D |
| `SWC-SY-FIDIAG` | Fault Injection / Limp-Home & Diagnostics Interface | `SWC-SY-DCMFSM` + `SWC-SY-DEMMAT` read-only island facet | `FiDiag_Run` on UDS indication / bench trigger; `LimpHomeCfg_Run` on mode change | ASIL-D / ASIL-B(D) / SEC |

**Scheduling and RTE/VFB boundary:** AUTOSAR CP OS schedules `Supervise_Run` as the highest-priority cyclic task (`10 ms` period *(illustrative)*, WCET `<= 3 ms`); `SafeStateOut_Run` is mapped to an interrupt/cyclic `2 ms` safety task *(illustrative)* with reaction `<= 1 ms` on trip; `FiDiag_Run` runs in a lower-priority non-preemptible-bounded diagnostic task that is blocked whenever the safety state is not `NOMINAL` or `LIMP_HOME`. All cross-SWC communication uses static RTE/VFB ports with E2E-protected sender-receiver interfaces for unsafe-to-mix data; the dual-inverted safety state lives in a dedicated memory section with MPU write protection against `SWC-SY-FIDIAG`. No dynamic memory allocation is permitted in any of the three SWCs.

**Diagram 4 — ECU-SY-SAFE Software Architecture and SWC Partitioning** (traces `ARCH-SAFE-SWC-001`, `SWE2-SDV-001`).

```mermaid
flowchart TB
  subgraph ISLAND["ECU-SY-SAFE AUTOSAR CP safety island"]
    HW["Lockstep MCU WdgM CRC eFuse and dual-inverted output drivers"]
    BSW["AUTOSAR CP BSW CanIf CanDrv SecOC E2E IoHwAb Dio Dem Dcm"]
    RTE["Static RTE and VFB with MPU protected safety partition"]
    HBMON["SWC-SY-HBMON Cross-HPC health and E2E program-flow monitoring"]
    GATE["SWC-SY-SAFEGATE Safety state arbitration and MRM request"]
    FIDIAG["SWC-SY-FIDIAG Fault injection limp-home and diagnostics"]
    HW --> BSW --> RTE
    RTE --> HBMON
    RTE --> GATE
    RTE --> FIDIAG
    HBMON -->|"Supervision verdict and safe-default flags"| GATE
    GATE -->|"Latched safety state and evidence trigger"| FIDIAG
    FIDIAG -.->|"Read-only DID and veto request no state write"| GATE
  end
  CAN["CAN FD safety channel"] --> BSW
  BSW --> IO["Hard-wired brake steer and HV inhibit"]
  FIDIAG --> EDR["ECU-SY-EDR"]
  FIDIAG --> DEM["ECU-SY-DEM and ECU-SY-DCM"]
```

**Diagram 5 — Top-Level Safety State Machine and Limp-Home Transitions** (traces `REQ-SAFE-SAFE-001`, `REQ-SAFE-DIAG-002`).

```mermaid
stateDiagram-v2
  state "Power-On Self-Test" as POST
  state "Nominal Supervision" as NOM
  state "Degraded Monitoring" as DEG
  state "Limp-Home Hold" as LIMP
  state "Safe State Latched" as SAFESTOP
  state "Authorised Reset Required" as LATCHED
  [*] --> POST
  POST --> SAFESTOP : "BIST or lockstep or calibration fault"
  POST --> NOM : "All BIST checks pass and gate released"
  NOM --> DEG : "E2E some lost or single channel degraded"
  DEG --> NOM : "E2E OK for calibrated recovery window"
  DEG --> SAFESTOP : "Debounce limit reached or eFuse trip"
  NOM --> SAFESTOP : "Heartbeat three-miss or program-flow violation"
  SAFESTOP --> LIMP : "Vehicle speed below limp-home release threshold and no hard fault"
  SAFESTOP --> LATCHED : "Latching ASIL-D fault or tamper evidence required"
  LIMP --> LATCHED : "Supervision not restored within calibrated limp-home timeout"
  LATCHED --> POST : "Authorised service clear and power cycle"
  LIMP --> NOM : "All channels healthy and authorised reset"
```

---

## 6. Per-SWC Design (SWE.3 / SWE.4)

### 6.1 `SWC-SY-HBMON` — Cross-HPC Health & E2E/Program-Flow Monitoring

**Responsibility:** receive and validate all safety-relevant CAN FD supervision frames, execute E2E Profile 4 checks and optional SecOC freshness verification, monitor cross-HPC program-flow checkpoints and hardware eFuse/bus-guardian plausibility, maintain per-channel debounce counters, and publish a supervision verdict plus safe-default substitution flags to `SWC-SY-SAFEGATE`. ASIL-D.

| Direction | Port / signal | Type / protection | Period | Source / sink |
|---|---|---|---|---|
| In | Zone and HPC heartbeat frames | CAN FD, E2E Profile 4, optional SecOC MAC/freshness | `20 ms` *(illustrative)* | `ZCU-*`, `HPC-CENTRAL`, `HPC-ADAS` |
| In | Edge actuator status frames | CAN FD, E2E Profile 4 | `10 ms` *(illustrative)* | `ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-CH-BBW`, `ECU-PT-VCU` |
| In | eFuse trip, bus-guardian plausibility, supply/clock monitor | Discrete / ADC / SPI, dual-inverted where safety-relevant | Event / `10 ms` | Board hardware |
| In | AP program-flow checkpoint summary | E2E-protected status *(assumption: mirrored to island via safety channel)* | `20 ms` | `ara::phm` on `HPC-ADAS` |
| Out | `SupervisionVerdict`, `SafeDefaultMask`, `E2EErrorCounters` | Static RTE sender-receiver, ASIL-D | `10 ms` | `SWC-SY-SAFEGATE` |
| Out | `SupervisionEvent` | Dem event / EDR latch request | On fault transition | `SWC-SY-FIDIAG` |

**Scheduling:** `E2ECheck_Run` on PDU reception (interrupt-deferred, WCET `<= 0.2 ms` *(illustrative)*); `Supervise_Run` cyclic `10 ms`, WCET `<= 3 ms` *(illustrative)*. All state is statically allocated.

**Calibration:** `HeartbeatPeriod` `20 ms`, `MissLimit` `3`, `MaxDeltaCounter` `2`, `E2EErrorStormLimit` `5` per `100 ms`, `ProgramFlowCheckpointWindow` `20 ms`, `SafeDefaultMask` map — all *(illustrative)* and CRC-protected with last-known-good fallback.

**Diagram 6 — `SWC-SY-HBMON` Block Architecture** (traces `REQ-SAFE-FUN-002`, `REQ-SAFE-IF-001`).

```mermaid
flowchart LR
  CAN["CAN FD Rx PDUs"] --> E2E["E2E P04 check length CRC counter DataID"]
  SEC["SecOC freshness and MAC check optional"] --> E2E
  E2E --> DBG["Per-channel debounce and miss counters"]
  HWIO["eFuse bus-guardian and supply monitor"] --> PL["Plausibility and program-flow checkpoints"]
  DBG --> VERD["Supervision verdict and safe-default mask"]
  PL --> VERD
  VERD --> OUT["RTE port to SWC-SY-SAFEGATE"]
  DBG --> DEM["Dem and EDR event output"]
```

**Diagram 7 — `SWC-SY-HBMON` E2E and Heartbeat Decision Flowchart** (traces `REQ-SAFE-FUN-001`, `REQ-SAFE-PERF-001`).

```mermaid
flowchart TD
  RX["Receive supervision PDU"] --> LEN{"Length and DataID valid"}
  LEN -->|"No"| ERR["E2E_ERROR increment counter substitute safe default"]
  LEN -->|"Yes"| CRC{"CRC32 P4 and counter delta valid"}
  CRC -->|"No"| ERR
  CRC -->|"Yes"| FRESH{"SecOC freshness valid where configured"}
  FRESH -->|"No"| ERR
  FRESH -->|"Yes"| SEC{"MAC valid where configured"}
  SEC -->|"No"| ERR
  SEC -->|"Yes"| MISS["Reset miss counter for channel"]
  ERR --> LIMIT{"Debounce or storm limit reached"}
  LIMIT -->|"No"| DEG["Verdict DEGRADED safe-default mask set"]
  LIMIT -->|"Yes"| TRIP["Verdict LOST demand arbitration"]
  MISS --> TIMEOUT{"All expected channels received within window"}
  TIMEOUT -->|"No"| LIMIT
  TIMEOUT -->|"Yes"| OK["Verdict NOMINAL"]
```

**Diagram 8 — `SWC-SY-HBMON` Reception and Fault Injection Sequence** (traces `ITP-SAFE-002`, `UC-SAFE-003`).

```mermaid
sequenceDiagram
  participant ZCU as ZCU-FL
  participant HPC as HPC-ADAS
  participant CAN as CAN FD safety channel
  participant HB as SWC-SY-HBMON
  participant FG as SWC-SY-SAFEGATE
  participant FI as SWC-SY-FIDIAG
  ZCU->>CAN: "Heartbeat P04 CRC counter DataID"
  HPC->>CAN: "Program-flow checkpoint and heartbeat P04"
  CAN->>HB: "PDU indication"
  HB->>HB: "E2E_P04Check and SecOC verify"
  HB->>FG: "SupervisionVerdict NOMINAL mask zero"
  Note over FI,HB: "Fault injection bench injects counter jump and CRC corruption"
  FI->>HB: "Bounded self-test PDU with invalid CRC"
  HB->>HB: "E2E_P04STATUS_ERROR debounce increment"
  HB->>FG: "SafeDefaultMask set and DEGRADED verdict"
  HB->>FI: "Dem event request with freeze frame"
```

**Diagram 9 — `SWC-SY-HBMON` E2E Supervision State Machine** (traces `REQ-SAFE-IF-001`, AUTOSAR E2E state semantics).

```mermaid
stateDiagram-v2
  state "Init Wait for First Valid PDU" as INIT
  state "E2E OK" as OK
  state "E2E OK Some Lost" as SOME
  state "E2E Repeated" as REP
  state "E2E Wrong Sequence" as SEQ
  state "E2E Error" as ERR
  state "Debounce Trip Lost" as LOST
  [*] --> INIT
  INIT --> OK : "STATUS_OK"
  INIT --> ERR : "STATUS_ERROR"
  OK --> SOME : "STATUS_OKSOMELOST"
  OK --> REP : "STATUS_REPEATED"
  OK --> SEQ : "STATUS_WRONGSEQUENCE"
  OK --> ERR : "STATUS_ERROR or NONEWDATA timeout"
  SOME --> OK : "STATUS_OK"
  SOME --> ERR : "STATUS_ERROR or storm limit"
  REP --> OK : "STATUS_OK"
  REP --> ERR : "STATUS_REPEATED repeated beyond limit"
  SEQ --> OK : "STATUS_OK"
  SEQ --> LOST : "WRONGSEQUENCE beyond MaxDeltaCounter"
  ERR --> OK : "STATUS_OK after recovery window"
  ERR --> LOST : "MissLimit or storm limit reached"
  LOST --> INIT : "Authorised reset and confirmed channels"
```

**Failure modes and DTC/UDS:**

| Failure mode | Detection | Reaction | Symbolic DTC / UDS |
|---|---|---|---|
| CRC32 or DataID mismatch, wrong length | `E2E_P04STATUS_ERROR` | Safe-default substitution, debounce, Dem event | `SY_SAFE_E2E_CRC`, `SY_SAFE_E2E_DATAID` via `0x19` |
| Counter jump or repetition | `WRONGSEQUENCE` / `REPEATED` | Safe-default substitution, channel degradation | `SY_SAFE_E2E_SEQ`, `U0140-87` (FTB `0x87`) lost upstream frames |
| SecOC freshness/MAC fail | Freshness window / MAC compare | Drop frame, treat as lost channel, security event | `SY_SAFE_SECOC_FAIL` + timestamped event to `ECU-SY-SOC` |
| Program-flow checkpoint missing | Logical supervision timeout | Verdict LOST, arbitration request | `SY_SAFE_PFM_TRIP` |
| eFuse or bus-guardian plausibility loss | Discrete/ADC dual readback | Immediate arbitration request | `SY_SAFE_EFUSE`, `SY_SAFE_BUSGUARD` |

### 6.2 `SWC-SY-SAFEGATE` — Safety State Arbitration & Minimum-Risk Manoeuvre Request

**Responsibility:** arbitrate the vehicle safety state from `SWC-SY-HBMON` verdicts, hardware monitor faults and limp-home policy; maintain dual-inverted safety state (active-low inhibit plus independent enable, stored as inverted bit pairs with CRC); command hard-wired safe-state outputs and verify readback; request MRM over the local ASIL-D channel; refuse all writes from non-safety planes. ASIL-D.

| Direction | Port / signal | Type / protection | Period | Source / sink |
|---|---|---|---|---|
| In | `SupervisionVerdict`, `SafeDefaultMask` | Static RTE ASIL-D | `10 ms` | `SWC-SY-HBMON` |
| In | Lockstep compare, windowed watchdog status, supply/clock monitor | Hardware register / WdgM | Event / `2 ms` | Board hardware |
| In | `VetoRequest`, `DiagnosticLock` | Read-only RTE / SOME/IP status with authorisation tag | Event | `ECU-SY-OTA`, `ECU-SY-DCM`, `ECU-SY-SEC` |
| Out | Dual-inverted hard-wired brake / steer / HV inhibit and telltale | Digital outputs with ADC readback, `<= 1 ms` *(illustrative)* reaction | Event / `2 ms` | Actuator discrete inputs |
| Out | `MRMRequest` (deceleration target, steering-centre inhibit, HV isolate) | Local ASIL-D CAN FD E2E Profile 4 | `10 ms` during trip | `ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-PT-VCU` |
| Out | `SafetyStateLatch`, `EvidenceTrigger` | CRC-protected NVM + RTE | On transition | `SWC-SY-FIDIAG`, `ECU-SY-EDR` |

**Scheduling:** `SafeStateOut_Run` on high-priority `2 ms` task *(illustrative)* plus immediate interrupt path for hard-wired inhibit; `GateBIST_Run` at startup. Dual-inverted state writer performs read-verify-write-verify with bounded retry `<= 3` *(illustrative)*.

**Calibration:** arbitration priority order (personal safety > safe stop > limp-home > nominal), `LimpHomeSpeedLimit` `40 km/h`, `LimpHomeDecel` `2.0 m/s2`, `LimpHomeTimeout` `120 s`, `ReadbackDebounce` `2` cycles — all *(illustrative)* and CRC-protected.

**Diagram 10 — `SWC-SY-SAFEGATE` Block Architecture** (traces `REQ-SAFE-FUN-003`, `REQ-SAFE-IF-003`).

```mermaid
flowchart LR
  V["Supervision verdict and safe-default mask"] --> ARB["Priority arbiter and dual-inverted state"]
  HW["Lockstep watchdog supply and clock monitors"] --> ARB
  VETO["Read-only veto and diagnostic lock requests"] --> AUTH["Authorization and FFI gate"]
  AUTH -->|"Decision request only"| ARB
  ARB --> DUAL["Dual-inverted output storage with CRC"]
  DUAL --> DRV["Hard-wired dual drivers and ADC readback"]
  DRV --> ACT["Brake steer HV inhibit and telltale"]
  ARB --> MRM["ASIL-D MRM request generator"]
  MRM --> CAN["Local ASIL-D CAN FD safety channel"]
  ARB --> LATCH["Safety state latch and EDR trigger"]
```

**Diagram 11 — `SWC-SY-SAFEGATE` Arbitration Decision Flowchart** (traces `REQ-SAFE-SAFE-001`, `REQ-SAFE-FUN-001`).

```mermaid
flowchart TD
  START["Arbitration cycle"] --> HWF{"Internal lockstep watchdog or supply fault"}
  HWF -->|"Yes"| HARD["Force hard-wired safe state immediately latch evidence"]
  HWF -->|"No"| DEB{"Supervision verdict LOST or eFuse trip"}
  DEB -->|"Yes"| MRMREQ["Assert MRM request controlled decel steering centre HV isolate"]
  DEB -->|"No"| LIMP{"Active limp-home hold"}
  MRMREQ --> RB{"Output readback matches dual-inverted command"}
  RB -->|"No"| HARD
  RB -->|"Yes"| LATCH["Latch safety state trigger EDR capture"]
  LIMP -->|"Yes"| HOLD["Maintain limp-home inhibit until authorised reset or recovery"]
  LIMP -->|"No"| NOM["Dual-inverted gate released nominal supervision"]
  NOM --> VETO{"Authenticated veto from update or diagnostic plane"}
  VETO -->|"Yes"| HOLD
  VETO -->|"No"| NOM
```

**Diagram 12 — `SWC-SY-SAFEGATE` MRM Request and Hard-Wired Inhibit Sequence** (traces `UC-SAFE-004`, `ATP-SAFE-003`).

```mermaid
sequenceDiagram
  participant HB as SWC-SY-HBMON
  participant FG as SWC-SY-SAFEGATE
  participant HW as Dual-inverted drivers
  participant ESC as ECU-CH-ESC
  participant EPS as ECU-CH-EPS
  participant VCU as ECU-PT-VCU
  participant EDR as ECU-SY-EDR
  HB->>FG: "Verdict LOST heartbeat three-miss"
  FG->>FG: "Write dual-inverted inhibit pair and CRC"
  FG->>HW: "Assert active-low inhibit and independent enable"
  HW-->>FG: "ADC readback of both output lines"
  FG->>ESC: "MRMRequest controlled deceleration E2E P04"
  FG->>EPS: "MRMRequest steering-centre inhibit E2E P04"
  FG->>VCU: "MRMRequest torque inhibit and HV isolate E2E P04"
  FG->>EDR: "EvidenceTrigger with StbM timestamp"
  Note over FG,HW: "Readback mismatch forces hard-wired safe state without software arbitration"
```

**Diagram 13 — `SWC-SY-SAFEGATE` Dual-Inverted Arbitration State Machine** (traces `REQ-SAFE-SAFE-002`, `REQ-SAFE-IF-003`).

```mermaid
stateDiagram-v2
  state "Gate Released Nominal" as REL
  state "Veto Hold" as VETO
  state "MRM Active" as MRM
  state "Hard-Wired Safe State" as HARD
  state "Limp-Home Hold" as LIMP
  state "Latched Safe Stop" as LATCH
  [*] --> HARD
  HARD --> REL : "BIST pass and dual-inverted readback OK"
  REL --> VETO : "Authenticated update or diagnostic veto"
  VETO --> REL : "Veto cleared and channels healthy"
  REL --> MRM : "Verdict LOST or eFuse trip"
  VETO --> MRM : "Verdict LOST or eFuse trip"
  MRM --> HARD : "Output readback mismatch or internal fault"
  MRM --> LIMP : "Speed below threshold and no latching fault"
  MRM --> LATCH : "Latching ASIL-D fault or tamper evidence"
  LIMP --> HARD : "Limp-home timeout expired"
  LIMP --> REL : "All channels restored and authorised reset"
  LATCH --> HARD : "Authorised service clear and power cycle"
```

**Failure modes and DTC/UDS:**

| Failure mode | Detection | Reaction | Symbolic DTC / UDS |
|---|---|---|---|
| Lockstep compare mismatch / internal ECC error | Hardware compare / ECC interrupt | Immediate hard-wired safe state, no software gating | `SY_SAFE_WDG_TRIP`, `SY_SAFE_LOCKSTEP` via `0x19` |
| Dual-inverted output pair disagreement or readback mismatch | ADC readback and inverted-pair compare | Force both lines to inhibit, latch evidence | `SY_SAFE_GATE_MISMATCH` |
| Windowed watchdog expiry | WdgM / hardware watchdog | Hardware-driven safe output, island reset | `SY_SAFE_WDG_TRIP` |
| Unauthorised write to safety state | MPU violation / auth tag reject | Reject request, security event, NRC `0x33`/`0x34` to requester | `SY_SAFE_FFI_DENIED` |
| MRM request E2E transmit fault | E2E Protect status / CAN Tx error | Fall back to hard-wired inhibit and telltale | `SY_SAFE_MRM_TX_FAIL`, `U0140-87` on peer |

### 6.3 `SWC-SY-FIDIAG` — Fault Injection / Limp-Home & Diagnostics Interface

**Responsibility:** provide (a) bounded, authenticated fault-injection self-test for bench and production-end-of-line verification of the supervision and gate paths, with hard interlocks so a field-injected fault cannot persist; (b) limp-home configuration readout and controlled parameter adaptation within a signed calibration envelope; (c) read-only UDS diagnostics (`0x10`, `0x19`, `0x22`, `0x29`, `0x31` gated), DTC/freeze-frame reporting and Dem/EDR event propagation. ASIL-D for latch/evidence path, ASIL-B(D) for diagnostic dispatch, SEC for authentication gate.

| Direction | Port / signal | Type / protection | Period | Source / sink |
|---|---|---|---|---|
| In | UDS request via DoIP-to-CAN route | ISO 14229-1 / ISO-TP, `0x29` Authentication proof | On tester request | `ECU-SY-DCM` |
| In | `SafetyStateLatch`, `SupervisionEvent`, `EvidenceTrigger` | Static RTE ASIL-D | On event | `SWC-SY-SAFEGATE`, `SWC-SY-HBMON` |
| In | Signed calibration and variant configuration record | CRC + HSM signature verdict | Boot / on update | `ECU-SY-HSM`, `ECU-SY-UCM` |
| Out | DTC / DFC, freeze frame, DID/RID responses | Dem / Dcm static API | On event / request | `ECU-SY-DEM`, `ECU-SY-DCM`, `ECU-SY-EDR` |
| Out | Bounded fault-injection stimulus | Internal RTE test port, single-shot with watchdog timeout `<= 20 ms` *(illustrative)* | Bench / EOL only | `SWC-SY-HBMON`, `SWC-SY-SAFEGATE` |
| Out | Limp-home parameter set | CRC-checked read-only calibration view | On mode change | `SWC-SY-SAFEGATE` |

**Scheduling:** `FiDiag_Run` event-triggered on UDS indication with WCET `<= 2 ms` *(illustrative)*; never preempts `Supervise_Run` or `SafeStateOut_Run`; access to safety state is read-only through MPU-protected memory. Fault-injection routine `0x31` is locked out whenever vehicle speed > `0 km/h` *(illustrative)* or any DTC is active, and is disabled in field configurations by variant coding *(assumption)*.

**Calibration:** `FiMaxDuration` `20 ms`, `FiMaxIterations` `1`, `LimpHomeSpeedLimit` `40 km/h`, `LimpHomeDecel` `2.0 m/s2`, `DTCDebounceThreshold` `3` events, DTC/DFC numbering and freeze-frame DID list — all *(illustrative)* pending OEM diagnostics authority.

**Diagram 14 — `SWC-SY-FIDIAG` Block Architecture** (traces `REQ-SAFE-DIAG-001`, `REQ-SAFE-SEC-002`).

```mermaid
flowchart LR
  UDS["UDS request from ECU-SY-DCM"] --> AUTH["0x29 Authentication and session gate"]
  AUTH -->|"Denied"| NRC["NRC 0x33 or 0x34 no state access"]
  AUTH -->|"Granted"| ROUTER["Read-only DID RID router"]
  ROUTER --> DID["DID supervision counters and calibration CRC"]
  ROUTER --> DTC["0x19 DTC and freeze-frame readout"]
  ROUTER --> FI["Bounded fault-injection sequencer with timeout"]
  ROUTER --> LIMP["Signed limp-home configuration view"]
  LATCH["Latched safety state and events"] --> MAT["Debounce maturity and EDR trigger"]
  MAT --> EDR["ECU-SY-EDR"]
  MAT --> DEM["ECU-SY-DEM"]
  FI -->|"Stimulus single-shot test port"| HB["SWC-SY-HBMON test input"]
  FI -->|"Stimulus single-shot test port"| FG["SWC-SY-SAFEGATE test input"]
```

**Diagram 15 — `SWC-SY-FIDIAG` Fault-Injection and Limp-Home Decision Flowchart** (traces `REQ-SAFE-SEC-002`, `REQ-SAFE-DIAG-001`).

```mermaid
flowchart TD
  REQ["0x31 RoutineControl or limp-home request"] --> AUTH{"0x29 Authentication and secured session valid"}
  AUTH -->|"No"| DENY["NRC 0x33 or 0x34 log security event"]
  AUTH -->|"Yes"| STATE{"Safety state NOMINAL or LIMP_HOME"}
  STATE -->|"No"| DENY
  STATE -->|"Yes"| GATES{"Standstill zero speed and voltage in window"}
  GATES -->|"No"| COND["NRC 0x22 conditions not correct"]
  GATES -->|"Yes"| CFG{"Bench or EOL variant coding enabled"}
  CFG -->|"No"| DENY
  CFG -->|"Yes"| BOUND{"Request within single-shot bounded stimulus envelope"}
  BOUND -->|"No"| DENY
  BOUND -->|"Yes"| RUN["Execute bounded stimulus with hardware timeout"]
  RUN --> VERIFY{"Expected supervision and gate reaction observed"}
  VERIFY -->|"Yes"| PASS["Positive response and Dem pass record"]
  VERIFY -->|"No"| FAIL["Force safe state latch DTC and EDR evidence"]
```

**Diagram 16 — `SWC-SY-FIDIAG` UDS Read-Only Diagnostic Sequence** (traces `UC-SAFE-006`, `ATP-SAFE-006`).

```mermaid
sequenceDiagram
  participant T as Workshop tester
  participant DCM as ECU-SY-DCM
  participant FI as SWC-SY-FIDIAG
  participant DEM as ECU-SY-DEM
  participant EDR as ECU-SY-EDR
  T->>DCM: "0x10 0x03 ExtendedDiagnosticSession"
  DCM->>FI: "Session indication and routing auth state"
  T->>DCM: "0x29 Authentication verifyCertificateUnidirectional"
  DCM-->>T: "Positive response authentication proof accepted"
  T->>DCM: "0x19 0x02 ReadDTCInformation"
  DCM->>FI: "Read-only DTC request"
  FI->>DEM: "Get DTC and freeze frame"
  DEM-->>FI: "DTC set with U0140-87 FTB 0x87"
  FI-->>DCM: "DTC data no actuator write"
  DCM-->>T: "Positive response DTC data"
  T->>DCM: "0x2E WriteDataByIdentifier safety calibration"
  DCM->>FI: "Privileged write attempt"
  FI-->>DCM: "Reject MPU protected no safety state write"
  DCM-->>T: "NRC 0x33 or 0x34 and security event logged"
  T->>DCM: "0x22 ReadDataByIdentifier EDR snapshot in secured session"
  DCM->>FI: "Authenticated EDR read request with sync status"
  FI->>EDR: "Read-only integrity checked snapshot"
  EDR-->>T: "Write-once evidence with timestamp sync status"
```

**Diagram 17 — `SWC-SY-FIDIAG` Diagnostic and Limp-Home State Machine** (traces `REQ-SAFE-DIAG-001`, `REQ-SAFE-CFG-002`).

```mermaid
stateDiagram-v2
  state "Default Session Read-Only" as DEF
  state "Extended Session Authenticated" as EXT
  state "Fault Injection Armed Bench Only" as FI
  state "Limp-Home Config View" as LIMP
  state "Denied Lockout" as DENY
  state "Evidence Retrieval Secured" as EVID
  [*] --> DEF
  DEF --> EXT : "0x10 0x03 and 0x29 Authentication OK"
  DEF --> DENY : "Privileged 0x2E or 0x31 attempt"
  EXT --> FI : "0x31 startRoutine standstill and bench coding OK"
  EXT --> LIMP : "0x22 read signed limp-home configuration"
  EXT --> EVID : "0x22 or 0x19 secured evidence readout"
  FI --> DEF : "Single-shot complete within timeout"
  FI --> DENY : "Unexpected reaction or timeout eFuse lockout"
  LIMP --> DEF : "Session timeout S3"
  EVID --> DEF : "Session timeout S3"
  DENY --> DEF : "Authorised reset and security event cleared"
```

**Failure modes and DTC/UDS:**

| Failure mode | Detection | Reaction | Symbolic DTC / UDS |
|---|---|---|---|
| Calibration or variant record CRC fault | Boot and runtime CRC check | Last-known-good calibration, inhibit OTA activation | `SY_SAFE_CFG_CRC`, NRC `0x22` on dependent routines |
| Bounded fault-injection timeout or unexpected reaction | Hardware test timeout `<= 20 ms` *(illustrative)* | Force hard-wired safe state, lock out routine until service reset | `SY_SAFE_FI_TIMEOUT`, `SY_SAFE_FI_UNEXPECTED` |
| Unauthenticated privileged write | `0x29` gate and MPU isolation | Reject, NRC `0x33`/`0x34`, timestamped security event | `SY_SAFE_FFI_DENIED` |
| Dem/NVM write or EDR CRC fault | Atomic CRC-checked update | Preserve last-known-good record, flag evidence degradation | `SY_SAFE_NVM_CRC`, `SY_EDR_STORAGE_FAULT` propagated from `ECU-SY-EDR` |
| Diagnostic session timeout or flood | S3 timer and token bucket *(assumption)* | Return to default session, rate-limit, no effect on supervision jitter | `SY_DCM_AUTH_DENIED` propagated from `ECU-SY-DCM` |

---

## 7. Module Design Contract, Code-Level Pattern and DFA (SWE.3 / SWE.4)

### 7.1 Module contract

| Module | Owner SWC | Interface | Internal state | Error handling |
|---|---|---|---|---|
| `SyE2eCheck` | `SWC-SY-HBMON` | `E2E_P04Check` + optional `SecOC_Verify` | Static `E2E_P04CheckStateType` per channel, debounce array, safe-default mask | Return `SY_E2E_OK`, `SY_E2E_DEGRADED`, `SY_E2E_LOST`; Dem event on transition |
| `SyDualState` | `SWC-SY-SAFEGATE` | `SyDualState_Write(command)` / `SyDualState_Read()` | `uint16 primary`, `uint16 inverted`, CRC16, bounded retry counter `<= 3` | On mismatch force inhibit, report `SY_SAFE_GATE_MISMATCH` |
| `SyFiSequencer` | `SWC-SY-FIDIAG` | `SyFi_Start(routineId)` / `SyFi_Tick()` | Static state enum, iteration counter `<= 1`, hardware deadline | On timeout force inhibit, lock out routine |

### 7.2 Code-level defensive pattern (SWE.4)

MISRA C:2025 / CERT C compliant constructs: static allocation only, bounded loops, explicit initialisation, dual-inverted safety enable check before any gate release, E2E status check before any safe-default clearance, Dem reporting on fault transition. Illustrative pattern *(illustrative)*:

```c
/* Static dual-inverted safety state: never writable from diagnostic plane. */
static uint16 sy_safe_primary;
static uint16 sy_safe_inverted;
static uint16 sy_safe_crc;

static boolean Sy_SafeStateValid(void)
{
    return ((sy_safe_primary == (uint16)(~sy_safe_inverted)) &&
            (sy_safe_crc == Sy_Crc16(&sy_safe_primary, sizeof(sy_safe_primary))));
}

static void Sy_SafeStateWrite(uint16 command)
{
    uint16 try_count = 0U;
    while (try_count < SY_MAX_WRITE_RETRY)   /* bounded loop, 3U (illustrative) */
    {
        sy_safe_primary = command;
        sy_safe_inverted = (uint16)(~command);
        sy_safe_crc = Sy_Crc16(&sy_safe_primary, sizeof(sy_safe_primary));
        if (Sy_SafeStateValid() == TRUE)
        {
            break;
        }
        try_count++;
    }
    if (Sy_SafeStateValid() == FALSE)
    {
        Sy_ForceHardWiredInhibit();          /* fail-safe without software arbitration */
        Dem_ReportErrorStatus(SY_SAFE_GATE_MISMATCH, DEM_EVENT_STATUS_FAILED);
    }
}
```

### 7.3 Dependent failure analysis and ASIL decomposition boundary

Per ISO 26262-9:2018 Clause 5, an ASIL D requirement may be decomposed only into permitted schemes — `ASIL D(D) + ASIL QM(D)`, `ASIL C(D) + ASIL A(D)`, or `ASIL B(D) + ASIL B(D)` — allocated to **sufficiently independent** elements; if independence fails, the original ASIL D is inherited by both elements. Random hardware failure metrics remain unchanged by decomposition. `ECU-SY-SAFE` implements the independent supervisor side of the D8 safety plane; decomposition claims against `HPC-ADAS` or `ZCU-*` are valid only with closed dependent failure analysis.

| Shared resource / coupling | Potential dependent failure | Control / independence argument | Verification |
|---|---|---|---|
| KL30 supply | Common-cause undervoltage disables monitor and monitored host | Independent KL30 branch with OR-ing and UV/OV supervision on island | `ITP-SAFE-001`, power fault injection |
| Clock / reset | Common clock drift or reset line stuck defeats lockstep and heartbeat | Local oscillator and independent reset/watchdog domain | `ITP-SAFE-001`, clock fault injection |
| CAN FD safety channel | Bus-off or flooding suppresses all heartbeats | Dedicated safety channel, bus-guardian plausibility, three-miss safe-state trip, IDS FFI | `ITP-SAFE-002`, `ATP-SAFE-004` |
| Software image / calibration | Identical defect or corrupt calibration in both channels | Diverse implementation, signed calibration with CRC and last-known-good fallback | `ATP-SAFE-008` |
| Key material / HSM | Compromised key forges SecOC heartbeat | HSM isolated keystore, monotonic freshness, revoked identity rejection via `ECU-SY-PKI` | `ATP-SAFE-004`, `ATP-SAFE-010` (D8 domain) |
| Combining / arbitration element | Monitor itself fails to assert safe state | Dual-inverted output storage, ADC readback, hardware watchdog as final independent backstop | `ITP-SAFE-001`, `UTP-SAFE-001` |

---

## 8. Calibration Ledger (Open Items)

All values below are *(illustrative)* or *(assumption)* pending OEM HARA/TARA, timing analysis and variant freeze. Ownership follows the D8 calibration ledger.

| Parameter | Current placeholder | Authority | Status |
|---|---|---|---|
| Heartbeat period / miss limit / FTTI | `20 ms` / `3` / `<= 80 ms` *(illustrative)* | OEM functional safety | Open |
| E2E DataID table and `MaxDeltaCounter` | Per-channel unique DataIDs, `2` *(illustrative)* | System architect | Open |
| SecOC freshness synchronisation and key rotation | Enabled per variant *(assumption)* | CSMS / TARA | Open |
| Limp-home speed, deceleration and timeout | `40 km/h`, `2.0 m/s2`, `120 s` *(illustrative)* | OEM vehicle dynamics + safety | Open |
| DTC/DFC numbering, freeze-frame DID list, EDR trigger thresholds | Symbolic names only | OEM diagnostics authority | Open |
| Fault-injection routine enablement and `0x29` authentication policy | Bench/EOL only *(assumption)* | CSMS + diagnostics authority | Open |
| SOTIF triggering-condition catalogue for MRM fallback | ODD exit / functional insufficiency list | SOTIF safety team | Open |

---

## Reality Cross-Check

- **Standards-backed:** ISO 26262-9:2018 Clause 5 / Table 1 decomposition schemes and Clause 7 dependent failure analysis; ISO 26262-6:2018 Clause 7.4.12 error-detection and error-handling mechanisms (range/plausibility checks, error detecting codes, program-flow and temporal monitoring by an external element, diverse redundancy, access violation control) and Annex D/E freedom-from-interference guidance; AUTOSAR E2E Profile 4 control fields (Length 16 bit, Counter 16 bit, CRC32 `0xF4ACFB13`, DataID 32 bit) and detectable communication faults; AUTOSAR CP `WdgM` Alive/Deadline/Logical supervision and AP `ara::phm` Alive/Deadline/Logical supervision with State Management and hardware watchdog fallback; ISO 21448:2022 SOTIF distinction between functional insufficiencies and ISO 26262 faults, and DDT fallback to a minimal risk condition.
- **Architectural reality:** in production E/E architectures an "independent safety island" is frequently a dedicated ASIL-D lockstep MCU or an isolated lockstep partition with its own supply and clock rather than a separate brand-named box; the canonical `ECU-SY-SAFE` naming denotes the architectural safety plane, not a mandated discrete hardware unit. `ECU-SY-EDR` is often co-located on the same tamper-evident island storage, while `ECU-SY-DCM` / `ECU-SY-DEM` / `ECU-SY-OTA` are distributed AUTOSAR software functions rather than single physical ECUs.
- **Important constraint from AUTOSAR:** E2E protection *detects* communication faults and reports status; it does not itself trigger reactions. The reaction (safe-default substitution and arbitration) must be implemented in the SWC, as `SWC-SY-HBMON` and `SWC-SY-SAFEGATE` do here. Similarly, AUTOSAR AP `ara::phm` notifies State Management and only escalates to a hardware watchdog reaction when State Management cannot handle the failure — on the independent island the hardware watchdog is the final backstop.
- **Contradictions / tensions resolved:** (1) a centralised HPC cannot own the ASIL-D safe-state gate because the TSN backbone is shared with non-safety traffic (G1/G4); (2) ASIL decomposition arithmetic alone does not grant independence — the DFA in Section 7.3 must close shared power, clock, bus and key coupling; (3) diagnostic DTC suspension must never mask a safety-plane latch; (4) SOTIF MRM hazards without a fault cannot be closed by E2E/watchdog mechanisms alone and need ODD/triggering-condition validation at vehicle level.
- **Unverified / open:** all numeric FTTI, current, power, temperature, debounce, limp-home and calibration values are *(illustrative)* or *(assumption)* pending OEM HARA, FMEDA, thermal and timing validation; no silicon FIT rates, SPFM/LFM/PMHF targets or OEM-specific numeric DTCs are asserted here.

---
`ECU-SY-SAFE` independent supervision and FFI containment respond to `W7-006`, `W7-007`, `W7-008`, `W1-019` and `W1-020` on memory/timing/control-flow interference and safety–cyber conflicts.

## References

1. ISO 26262-9:2018 — Road vehicles, functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5 requirements decomposition, Table 1 permitted ASIL decomposition schemes, Clause 6 coexistence, Clause 7 dependent failures) — <https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf> — accessed 2026-12-26.
2. ISO 26262-9:2018 — ISO catalogue entry — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
3. ISO 26262-6:2018 — Road vehicles, functional safety, Part 6: product development at the software level (Clause 6.4.1 software safety requirements, Clause 7.4.10-7.4.12 safety mechanisms, Annex D freedom from interference, Annex E dependent failure analysis) — <https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-6-2018.pdf> — accessed 2026-12-26.
4. ISO 26262-6:2018 — ISO catalogue entry — <https://www.iso.org/standard/68388.html> — accessed 2026-12-26.
5. AUTOSAR Classic Platform R24-11 — Specification of SW-C End-to-End Communication Protection Library (`E2E_P04Protect`/`E2E_P04Check`, `E2E_P04CheckStatusType`, `MaxDeltaCounter`, `DataID`) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf> — accessed 2026-12-26.
6. AUTOSAR FO — E2E Protocol Specification (Profile 4 control fields and detectable communication faults table) — <https://www.autosar.org/fileadmin/standards/R19-03/FO/AUTOSAR_PRS_E2EProtocol.pdf> — accessed 2026-12-26.
7. AUTOSAR Classic Platform R24-11 — Specification of Watchdog Manager (Alive, Deadline and Logical supervision) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf> — accessed 2026-12-26.
8. AUTOSAR Adaptive Platform R25-11 — Specification of Platform Health Management (notification to State Management, hardware watchdog reaction) — <https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf> — accessed 2026-12-26.
9. AUTOSAR Adaptive Platform R25-11 — Explanation of Adaptive Platform Design (Section 17.2 E2E protection for AP/CP communication) — <https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf> — accessed 2026-12-26.
10. ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF: functional insufficiency, triggering conditions, DDT fallback, minimal risk condition) — <https://cdn.standards.iteh.ai/samples/77490/d9843a45e11947e0aa79aaf2f00b65a8/ISO-21448-2022.pdf> — accessed 2026-12-26.
11. ISO 21448:2022 — ISO catalogue entry — <https://www.iso.org/standard/77490.html> — accessed 2026-12-26.
12. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
13. ISO 14229-1:2020 — Unified diagnostic services, application layer — <https://www.iso.org/standard/72439.html> — accessed 2026-12-26.
14. UN Regulation No. 155 [2025/5] consolidated text, EUR-Lex — <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> — accessed 2026-12-26.
15. AUTOSAR standards portal — <https://www.autosar.org/standards/> — accessed 2026-12-26.
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)

