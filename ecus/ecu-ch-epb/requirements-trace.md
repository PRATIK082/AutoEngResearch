# ECU-CH-EPB Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-epb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-epb.md).

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EPB-FUN-001` | SYS.1 / SWE.1 | Apply, hold and release both rear parking clamps with self-locking spindles and hold on a 20 % up/down gradient without supply current | UN R13-H Annex 3 parking hold; [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26 | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-005`, `UC-CH-007` | `ATP-EPB-001` 20 % grade hold; `STP-EPB-001` HIL | `UC-EPB-001` |
| `REQ-EPB-FUN-002` | SWE.1 / SWE.3 | Infer clamp force from motor current using a temperature, voltage and ageing compensated map, and drive dual H-bridges to target clamp without a mandatory clamp-load sensor | [EPB clamp-force worked example](https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate), accessed 2026-12-26; [web-evidence G5](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-005` | `UTP-EPB-CLAMP-001`, `ATP-EPB-002` cold dyno | `UC-EPB-001`, `UC-EPB-005` |
| `REQ-EPB-FUN-003` | SWE.1 / SWE.3 | Interlock park release to driver command, `ECU-CH-BBW` service-brake availability, drive torque and standstill safing *(assumptions pending OEM calibration)* | [Design and Control of an Electric Park Brake](https://www.researchgate.net/publication/296664252_Design_and_Control_of_an_Electric_Park_Brake), accessed 2026-12-26 | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-005`, `REQ-CH-IF-003` | `ITP-EPB-003` interlock matrix | `UC-EPB-002` |
| `REQ-EPB-FUN-004` | SYS.2 / SWE.1 | On crash or UN R13-H 02 low-energy emergency stop, apply and hold EPB on independent CRIT-2 supply even if primary `BBW` reserve is depleted | [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26; [web-evidence G3](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P0 *(illustrative)* | `REQ-CH-SAF-001`, `REQ-CH-PERF-004` | `ATP-EPB-005` 8+1 + emergency stop | `UC-EPB-004` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EPB-PERF-001` | SYS.1 | Achieve 20 % up/down gradient hold with a current-derived clamp margin that tolerates -25 C cold-grease efficiency loss *(illustrative worked example ~30 % clamp loss at unchanged current)* | [EPB clamp-force worked example](https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-FUN-005`, `REQ-CH-ENV-004` | `ATP-EPB-002` cold/hot grade hold | `UC-EPB-001` |
| `REQ-EPB-PERF-002` | SYS.2 | Apply time 0.3–0.8 s and post-crash hold for 12 V window *(assumption pending caliper dyno and supply sizing)* | [web-evidence §3](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 | ASIL-D / P1 *(assumption)* | `REQ-CH-PERF-001` | `ATP-EPB-003` apply-time dyno | `UC-EPB-001`, `UC-EPB-004` |
| `REQ-EPB-PERF-003` | SYS.2 / SWE.2 | Detect and react to clamp-loss, rail-loss or partition FFI faults within a **hazard-derived FTTI** *(illustrative 100–300 ms supervision budget; self-locking spindle provides mechanical hold endurance)* | [web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-4:2018 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-001`, `REQ-CH-SAF-005` | `STP-EPB-003` fault-injection timing | `UC-EPB-005` |
| `REQ-EPB-PERF-004` | SWE.2 | Run EPB control at 10 ms and VDC safety status supervision at 5 ms *(illustrative)* with bounded jitter and WCET under ZCU bus load | `REQ-CH-PERF-003` | ASIL-D / P0 *(illustrative)* | `REQ-CH-PERF-003` | `ITP-EPB-002` timing trace | `UC-EPB-001`, `UC-EPB-004` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EPB-SAF-001` | SYS.1 / HAZ | `HAZ-EPB-001` unintended park release on gradient; `HAZ-EPB-002` unintended clamp apply while moving; mapped to `SG-CH-01/05` *(OEM HARA pending)* | HARA of loss of parking hold and unintended deceleration | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-005`, `REQ-CH-SAF-001` | `ATP-EPB-SYS1-001`, `STP-EPB-003` | `UC-EPB-001`, `UC-EPB-005` |
| `REQ-EPB-SAF-002` | SYS.2 / HWE | Demonstrate MPU-backed ASIL-D / QM coexistence and FFI (memory, timing, communication, DMA) per ISO 26262-6/-9; otherwise EPB inherits the highest ASIL of the ZCU | [ISO 26262-6:2018 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), accessed 2026-12-26; [web-evidence G4](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P0 | `REQ-CH-SAF-005`, `G4` | `STP-EPB-004` MPU/WCET/FFI proof | `UC-EPB-005` |
| `REQ-EPB-SAF-003` | SWE.1 / SWE.3 | Dual-inverted motor-drive enable storage, dual H-bridge current feedback, independent CRIT-2 hold supply monitor and E2E verdict gate before any motor energisation | Defensive SSR pattern | ASIL-D / P0 *(illustrative)* | `REQ-CH-SAF-003`, `SWE-CH-001` | `UTP-EPB-SAFETY-001`, `ITP-EPB-003` | `UC-EPB-005` |
| `REQ-EPB-SAF-004` | SYS.2 | Safe state on single caliper or partition fault = re-apply healthy caliper, request `ECU-CH-BBW` hydraulic hold, latch DTC and warn; never release both clamps on a single fault | [web-evidence G13](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 | ASIL-D / P0 *(illustrative)* | `REQ-CH-SAF-001`, `REQ-CH-ENV-003` | `STP-EPB-003` dual-fault matrix | `UC-EPB-004`, `UC-EPB-005` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EPB-SEC-001` | SYS.2 / HWE | HSM-rooted secure boot with signed A/B rollback-protected images on the ZCU-RL ASIL-D partition before enabling caliper drives | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26 | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-EPB-006` tampered image test | `UC-EPB-005` |
| `REQ-EPB-SEC-002` | SWE.2 | Protect park/hold requests and crash/post-crash flags with AUTOSAR E2E P04/P05 and SecOC MAC + freshness at the zonal gateway; protect Ethernet status with MACsec | [AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26 | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-SEC-003` | `ITP-EPB-005` replay/forgery rejection | `UC-EPB-004`, `UC-EPB-005` |
| `REQ-EPB-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` clamp-map calibration writes and `0x31` release/learn routines unless UDS `0x27` SecurityAccess or `0x29` Authentication passes *and* standstill + service-brake safing holds *(assumption)* | `REQ-CH-SEC-004`; ISO 14229-1:2026 distinguishes `0x27` from `0x29` | ASIL-D / SEC-P0 | `REQ-CH-SEC-004` | `ITP-EPB-006` negative-response test | `UC-EPB-005` |
| `REQ-EPB-SEC-004` | SYS.2 | Block OTA activation while `EPB_APPLYING`, `EPB_HOLD` or post-crash hold is active; log security events to `ECU-SY-EDR` / IDS | [UN R156 01 series](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | ASIL-D / SEC-P1 | `REQ-CH-SEC-003` | `ATP-EPB-006` OTA inhibition | `UC-EPB-005` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EPB-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and via DoIP ISO 13400 | `REQ-CH-DIA-001`; ISO 14229-1:2026 `0x27` + `0x29` | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-EPB-006` UDS conformance | `UC-EPB-005` |
| `REQ-EPB-DIA-002` | SWE.1 | Latch DTC + freeze frame for motor H-bridge open/short, current-to-clamp deviation, cold-map mismatch, CRIT-2 supply loss, partition FFI violation, E2E/SecOC loss and release-interlock fault; drive park warning lamp | `REQ-CH-DIA-002`; D2 baseline `C1A10` / `U0121` *(illustrative)* | ASIL-D / P0 | `REQ-CH-DIA-002` | `STP-EPB-003` fault injection | `UC-EPB-005` |
| `REQ-EPB-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for clamp-current learn, spindle travel learn and release-drag check only under authenticated standstill safing | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-EPB-007` routine abort on motion | `UC-EPB-005` |
| `REQ-EPB-DIA-004` | SYS.2 | Report RXSWIN, part-number and calibration-signature DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified parking software | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-EPB-006` RXSWIN check | `UC-EPB-005` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EPB-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, enable auto-hold and UN R13-H 02 low-energy emergency standstill hold after regen/friction blend | [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26 | ASIL-D / P0 *(illustrative)* | `REQ-CH-VAR-001` | `ATP-EPB-005` BEV emergency hold | `UC-EPB-003`, `UC-EPB-004` |
| `REQ-EPB-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, accept ADS/MRM standstill hold only with SecOC and ISO 21448 ODD validity; cancel on confidence loss | [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26 | ASIL-D / P0 *(illustrative)* | `REQ-CH-VAR-002` | `STP-EPB-007` SOTIF trigger injection | `UC-EPB-004` |
| `REQ-EPB-VAR-003` | SYS.2 | In `VAR-CVAN-001`, select heavy-vehicle clamp target and trailer grade margin via signed variant coding *(assumption)* | `REQ-CH-VAR-003` | ASIL-D / P1 *(illustrative)* | `REQ-CH-VAR-003` | `ATP-EPB-007` heavy grade hold | `UC-EPB-001` |
| `REQ-EPB-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth so any packaging merge into a brake controller never drops ASIL-D goals, DTC ownership or `Implements` traces | `REQ-CH-VAR-004`, [web-evidence G1](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-EPB-008` variant-matrix audit | `UC-EPB-005` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EPB-IF-001` | SYS.2 / SWE.2 | Protect EPB CAN FD PDUs with AUTOSAR E2E Profile 5 (CRC-16 poly 0x1021, 8-bit counter, implicit 16-bit Data ID) or Profile 4 (CRC-32P4, 16-bit counter, length, 32-bit Data ID), little-endian encoding on zonal bus | [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-IF-001`, `REQ-CH-IF-005` | `ITP-EPB-005` CRC/counter injection | `UC-EPB-001`, `UC-EPB-004` |
| `REQ-EPB-IF-002` | SWE.1 | Accept `CH_EPB_ApplyReq` only with valid E2E (+ SecOC for ADS/SRS paths) and heartbeat <= 100 ms *(illustrative)*; on timeout keep current clamp state and request `ECU-CH-BBW` hold | `REQ-CH-IF-004`, `REQ-CH-IF-005` | ASIL-D / P0 | `REQ-CH-IF-004`, `REQ-CH-IF-005` | `STP-EPB-005` timeout injection | `UC-EPB-004` |
| `REQ-EPB-IF-003` | SWE.2 | Publish `CH_EPB_ClampAct` (kN), `CH_EPB_HoldState` (enum), `CH_EPB_ReleaseOk` (bool), `CH_EPB_Health` (bitfield) and `CH_EPB_GradeMargin` (ratio) with explicit units and scaling | D2 §6 `ECU-CH-EPB` signal list | ASIL-D / P0 | `REQ-CH-IF-005`, D2 §6 | `ITP-EPB-002` signal matrix check | `UC-EPB-001`, `UC-EPB-002` |
| `REQ-EPB-IF-004` | HWE / SWE.1 | Supervise LIN park switch and dual rear motor H-bridge current/position feedback with open/short detection and timeout; passive self-locking spindle retains clamp on bus or logic loss | `REQ-CH-IF-005` | ASIL-D / P0 | `REQ-CH-IF-005`, `HWE-CH-002` | `STP-EPB-008` pin-level fault injection | `UC-EPB-001`, `UC-EPB-005` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EPB-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so disturbance cannot release clamps or drive motors unintentionally; TPMS/RF coexistence in `ZCU-RR`/`ZCU-RL` | `REQ-CH-ENV-001`; [UN R10 family](https://unece.org/transport/vehicle-regulations), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-EPB-009` EMC chamber | `UC-EPB-005` |
| `REQ-EPB-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start without unintended clamp release or calibration loss | `REQ-CH-ENV-002` | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-EPB-010` supply transient bench | `UC-EPB-005` |
| `REQ-EPB-ENV-003` | SYS.2 / HWE | Feed EPB hold from `PWR-LV-CRITICAL` CRIT-2 independent of comfort shedding; common-cause eFuse / 12 V / 48 V DC/DC FMEA shall prove one trip cannot remove both EPB hold and `BBW` braking | `REQ-CH-ENV-003`; [web-evidence G13](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P0 | `REQ-CH-ENV-003`, `HWE-CH-003` | `STP-EPB-004` supply FMEA + injection | `UC-EPB-004` |
| `REQ-EPB-ENV-004` | HWE / SWE.1 | Qualify current-to-clamp model from -40 to +85 C including cold grease (-25 C ~30 % loss example) and voltage sag; thermally derate motor duty without dropping 20 % grade hold margin | [EPB clamp-force worked example](https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-ENV-004`, `REQ-CH-ENV-005` | `ATP-EPB-002` thermal/cold soak | `UC-EPB-001` |

---
