# ECU-CH-CRASH Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-crash.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-crash.md).

## 2. Use Cases and Requirements

### 2.1 Use cases

| ID | Use case | Actor / trigger | End-to-end outcome | Trace |
|---|---|---|---|---|
| `UC-CH-CRASH-001` | Frontal crash discrimination and firing | PSI5 satellites + internal accel + safing sensor | Main µC classifies, safety µC confirms safing, AND-gated dual-inverted FET fires squibs/tensioners within sensing+inflator budget [R6][R9] | `REQ-CRASH-FUN-002`, `REQ-CRASH-SAF-001` |
| `UC-CH-CRASH-002` | Side and rollover discrimination | Side satellite accel / pressure sensor | Zone-specific deployment or inhibit; no unintended opposite-side firing | `REQ-CRASH-FUN-003`, `REQ-CRASH-PERF-002` |
| `UC-CH-CRASH-003` | PSI5 satellite dropout or CRC error | Sensor wiring break / EMI | Satellite status fault, degraded discriminator or inhibited dependent firing loop, `B0003` *(illustrative)* | `REQ-CRASH-SAF-002`, `REQ-CRASH-DIA-002` |
| `UC-CH-CRASH-004` | Battery severed early in crash | Pyro capacitor autarky | 100–200 ms capacitor keeps dual-µC decision and 18 V deployment rail alive [R6] | `REQ-CRASH-ENV-002` |
| `UC-CH-CRASH-005` | Post-crash HV isolation and brake hold | Confirmed crash event | HV disconnect request to `ECU-EN-PWR` (UN R100), brake hold to `VDC`/`EBCM`, EDR snapshot [R4] | `REQ-CRASH-FUN-004`, `REQ-CRASH-DIA-003` |
| `UC-CH-CRASH-006` | Safing diagnostic and authenticated service | Workshop tester / OTA orchestrator | UDS `0x31` safing/capacitor self-test interlocked to speed zero and safing verified; `0x22` EDR read under `0x29` | `REQ-CRASH-DIA-001`, `REQ-CRASH-SEC-002` |

### 2.2 Mandatory requirement types (all 8, 26 rows)

Reference tags `[R1]`–`[R11]` resolve in `## References`; canonical traces point to D2 domain baseline IDs.

| ID | Type | Requirement statement | ASIL / Priority | Source / Trace | Verification | Linked UCs |
|---|---|---|---|---|---|---|
| `REQ-CRASH-FUN-001` | Functional | Acquire dual parallel PSI5 satellite channels at 125 kbps (189 kbps optional), verify parity or 3-bit CRC and timestamp with 1 µs resolution [R7] | ASIL D / P0 | `UC-CH-CRASH-001`, `UC-CH-CRASH-003`; [R7] | PSI5 bus conformance + ITP | 001–003 |
| `REQ-CRASH-FUN-002` | Functional | Perform main-µC crash discrimination and safety-µC safing confirmation; AND-gated dual-inverted firing decision inside the ACU, with external safing FET interlock [R6] | ASIL D / P0 | `UC-CH-CRASH-001`; `REQ-CH-SAF-003` | HIL crash pulse replay + STP | 001 |
| `REQ-CRASH-FUN-003` | Functional | Classify frontal, side and rollover severity and select zone-specific squib/tensioner loops; inhibit loops outside their triggering conditions | ASIL D / P0 | `UC-CH-CRASH-002`; [R9] | Crash-pulse matrix ATP | 001, 002 |
| `REQ-CRASH-FUN-004` | Functional | On confirmed crash, request HV isolation via `ECU-EN-PWR` (UN R100), post-crash brake hold via `VDC`/`EBCM`/`EPB` and write tamper-evident EDR snapshot | ASIL D / P0 | `UC-CH-CRASH-005`; [R4] | Vehicle post-crash ATP | 005 |
| `REQ-CRASH-PERF-001` | Performance / timing | Complete sensing and discrimination within 10–15 ms and issue inflator command within 2–3 ms; bag inflation ~30 ms [R9] | ASIL D / P0 | `REQ-CH-PERF-002`; [R9] | Crash-pulse HIL + sled ATP | 001, 002 |
| `REQ-CRASH-PERF-002` | Performance / timing | Unintended-deployment FTTI 10 ms *(illustrative)* with dual-µC AND gating; ASIL D probabilistic target `10^-8 /h` class [R6] | ASIL D / P0 | `SF-CH-003`; [R6] | FTA/FMEDA + probabilistic model checking | 001, 002 |
| `REQ-CRASH-PERF-003` | Performance / timing | PSI5 frame rate 125 kbps nominal (189 kbps optional), 8–24 data bits + parity or 3-bit CRC, ~50 mA sensor quiescent + 20 mA data sink, 1 µs timestamp [R7] | ASIL D / P0 | `REQ-CH-IF-002`; [R7] | PSI5 physical-layer + ITP | 001, 003 |
| `REQ-CRASH-SAF-001` | Safety (ISO 26262) | Prevent unintended pyro firing: dual-µC AND decision, independent safing sensor gate, dual-inverted enable flags, external safing FETs and two isolated deployment voltage regulators [R6] | ASIL D / P0 | `SF-CH-003`; [R6] | Fault injection + probabilistic FMEA + STP | 001, 002 |
| `REQ-CRASH-SAF-002` | Safety (ISO 26262) | Detect PSI5 satellite dropout, CRC/parity error, stuck internal accelerometer and safing disagreement; inhibit affected firing loop and latch warning [R7] | ASIL D / P0 | `REQ-CH-SAF-003`; [R7] | Satellite fault injection + STP | 003 |
| `REQ-CRASH-SAF-003` | Safety (ISO 26262 / SOTIF) | Distinguish non-crash high acceleration (pothole, rough road, curb strike) from deployable crash via multi-sensor correlation and triggering-condition log to address functional insufficiency without E/E fault [R5] | ASIL D / P0 | `REQ-CH-SAF-004`; [R5] | Scenario-based SOTIF verification | 001, 002 |
| `REQ-CRASH-SEC-001` | Security (ISO/SAE 21434) | Authenticate post-crash CAN FD status and any external deployment-request or service PDUs with SecOC MAC + freshness value (`16-bit SecOCDataId`, big-endian `DataToAuthenticator`) [R2] | ASIL D / SEC / P0 | `REQ-CH-SEC-005`; [R2] | STP fuzz + replay test | 005, 006 |
| `REQ-CRASH-SEC-002` | Security (ISO/SAE 21434) | Gate pyro loop diagnostic routines, discriminator calibration and EDR retrieval behind UDS `0x27` SecurityAccess / `0x29` Authentication per ISO 14229-1:2026; sign OTA images under UN R156 01 series [R11] | SEC / P0 | `REQ-CH-SEC-002`, `REQ-CH-DIA-004`; UN R155/R156 | Penetration + secure-boot test | 006 |
| `REQ-CRASH-SEC-003` | Security (ISO/SAE 21434) | Keep all squib firing independent of unauthenticated external commands; store keys and verify MAC in HSM; log security events without suppressing valid crash deployment | ASIL D / SEC / P0 | `REQ-CH-SEC-004`; [R6] | Fault-injection + log audit | 001, 006 |
| `REQ-CRASH-DIA-001` | Diagnostics (ISO 14229) | Support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and DoIP; `0x31` safing/capacitor routine aborts if speed `> 0` or safing not verified | P0 | `REQ-CH-DIA-001`, `REQ-CH-DIA-004` | UDS conformance + interlock test | 006 |
| `REQ-CRASH-DIA-002` | Diagnostics (ISO 14229) | Store DTC `B0001`–`B0050` family *(illustrative canonical ACU codes)* with freeze-frame DID on first confirmed fault; log PSI5 satellite dropout and squib resistance out of range | ASIL D / P0 | `B0001`–`B0050`; `REQ-CH-DIA-002` | Dem fault injection + STP | 003 |
| `REQ-CRASH-DIA-003` | Diagnostics (ISO 14229) | Record EDR deployment time 0–250 ms with `+/-2 ms` accuracy and 1 ms resolution [R9][R10]; authenticate EDR retrieval and lock out pyro diagnostics until authenticated service reset | ASIL D / P0 | `REQ-CH-DIA-004`; [R9][R10] | EDR retrieval + tamper test | 005, 006 |
| `REQ-CRASH-CFG-001` | Configuration / variant | Resolve `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` at `LV_INIT` from signed `NvM` variant block and board straps; CRC mismatch inhibits firing loops (`B0001`) while keeping EDR active | ASIL D / P0 | `REQ-CH-CFG-001`; `VAR-*` baseline | Variant matrix ITP | 001–006 |
| `REQ-CRASH-CFG-002` | Configuration / variant | Load variant-specific discriminator thresholds, satellite topology and enabled pyro channels from signed calibration DIDs; no run-time variant switching while vehicle is moving | ASIL D / P0 | `REQ-CH-CFG-002`; *(calibration policy)* | DID write/verify ITP | 001–003 |
| `REQ-CRASH-CFG-003` | Configuration / variant | Gate pedestrian hood pyro channel by `PedHoodPyroEnable` feature bit and variant market DID; `VAR-CVAN-001` reports `B0010` *(illustrative)* on hood command | ASIL D / P1 | `REQ-CH-CFG-003`; [R3] | Variant + security ITP | 002, 006 |
| `REQ-CRASH-IF-001` | Interface | ACU status, post-crash brake hold and HV-isolation request PDUs use AUTOSAR E2E Profile 5: CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header, `MaxDeltaCounter` [R2] | ASIL D / P0 | `REQ-CH-IF-001`; [R2] | E2E verdict-matrix ITP | 004, 005 |
| `REQ-CRASH-IF-002` | Interface | PSI5 two-wire unshielded link carries power and Manchester-encoded current-modulated data at 125 kbps (189 kbps optional); external satellite sensor range `+/-120/240/480 g` class *(production sensor family [R7])* | ASIL D / P0 | `REQ-CH-IF-002`; [R7] | PSI5 physical-layer ITP | 001, 003 |
| `REQ-CRASH-IF-003` | Interface | Publish `CH_CRASH_Pulse`, `CH_CRASH_Class`, `CH_CRASH_FireCmd`, `CH_CRASH_HVIsolateReq`, `CH_CRASH_EDRReady` to `VDC`, `EBCM`, `EPB` and `ECU-EN-PWR`; timeout 2 cycles *(illustrative)* | ASIL D / P0 | `REQ-CH-IF-003`; [R4] | Network trace + ITP | 005 |
| `REQ-CRASH-ENV-001` | Environmental / EMC / thermal / power | Comply with UN R10 EMC, ISO 16750 and LV 124 electrical/mechanical stress; no unintended firing during conducted transient, ESD or vibration test | ASIL D / P0 | `REQ-CH-ENV-001`; [R3] | EMC / environmental ATP | 001–006 |
| `REQ-CRASH-ENV-002` | Environmental / EMC / thermal / power | Fire-energy capacitor storage sized for 100–200 ms autarkic operation; nominal 18 V deployment rail, two fully isolated deployment voltage regulators, capacitor charge diagnostics [R6] | ASIL D / P0 | `HWE-CH-001`; [R6] | Battery-cut sled ATP + STP | 004 |
| `REQ-CRASH-ENV-003` | Environmental / EMC / thermal / power | Capacitor ESR and squib-loop resistance derate across -40 to +85 °C ambient *(assumption)*; start-up charge timeout latches `B0002` *(illustrative)* and inhibits deployment without hiding crash logging | ASIL D / P1 | `REQ-CH-ENV-003`; *(assumption)* + [R6] | Thermal chamber + ATP | 004, 006 |

---
