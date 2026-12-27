# ECU-SY-SAFE Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-safe.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-safe.md).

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
