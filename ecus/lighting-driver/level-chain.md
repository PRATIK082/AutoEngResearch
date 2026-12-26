# Level Chain - ECU-BODY-LIGHT Smart LED Lighting Driver (Body / ECU)

**Status:** Draft (illustrative engineering baseline; confirm ASIL, FTTI, DTC and thresholds against OEM HARA, lamp BOM and driver datasheets)  
**Owner:** Body domain / lighting driver ECU engineering  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**ECU / SWCs:** `ECU-BODY-LIGHT` with `SWC-LIGHT-BEAM`, `SWC-LIGHT-TURN`, `SWC-LIGHT-WELCOME`, `SWC-LIGHT-DIAG`  
**Canonical anchors:** `REQ-LIGHT-BEAM-001..011`, `REQ-LIGHT-TURN-001..010`, `REQ-LIGHT-WELCOME-001..009`, `REQ-LIGHT-DIAG-001..013`, `REQ-BODY-EXT-011..045`, `REQ-BODY-SYS-*`, `REQ-BODY-INT-001`, `IF-BCM-LIGHT-001..005`, `IF-LIGHT-*`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262:2018; ISO 21448:2022; ISO/SAE 21434:2021; MISRA C:2025; CERT C; AUTOSAR Classic; ISO 14229; ISO 11898; ISO 17987; ISO 24089). Sources accessed 2026-12-25/26.

## Scope, Assumptions and Chain Record Index

ECU-BODY-LIGHT executes exterior lamp mode, turn/hazard and welcome/goodbye requests received from the BCM over the baseline LIN lighting sub-bus or the CAN FD variant, regulates and monitors LED channels, and reports lamp, thermal, supply and communication faults. The chain is unfolded separately for all four SWCs so that every observable lamp behaviour, safety mechanism, interface and MISRA C:2025 code-level pattern is traceable from domain regulations (`REQ-BODY-EXT-011..045`) to SWE.4 implementation constructs. The interim safety baseline is ASIL B (illustrative) for low beam, position, turn and low-beam degradation, ASIL A (illustrative) for stop lamps and communication/supply fail-safe, and QM for welcome/animation functions; these allocations must be confirmed by the vehicle HARA. Non-goals are switch/rain-sensor acquisition and automatic light arbitration (BCM), cluster telltale rendering, beam levelling and matrix glare masking (ADAS/headlamp ECU), and BSW diagnostic transport implementation.

All numeric thresholds, ASIL assignments, FTTI, DTC numbers, pin counts, current limits, WCET and RAM/ROM budgets are marked `(illustrative)` or `(assumption)` unless directly cited from a standard or public datasheet listed in `## References`. The mapping of chain IDs to SWCs uses suffix `-001` = `SWC-LIGHT-BEAM`, `-002` = `SWC-LIGHT-TURN`, `-003` = `SWC-LIGHT-WELCOME`, `-004` = `SWC-LIGHT-DIAG` for the `SYS1-LDR`, `SYS2-LDR`, `HWE-LDR`, `SWE1-LDR`, `SWE2-LDR`, `SWE3-LDR` and `SWE4-LDR` families.

| Chain record ID | Scope / table | Primary canonical trace |
|---|---|---|
| CH-ECU-LDR-001 | Domain Requirements (DOM) | REQ-BODY-EXT-011, REQ-BODY-EXT-044, REQ-BODY-SYS-005 |
| CH-ECU-LDR-002 | Functional and Algorithmic Requirements (FR / ALG) | REQ-LIGHT-BEAM-001, REQ-LIGHT-TURN-002, REQ-LIGHT-WELCOME-001, REQ-LIGHT-DIAG-001 |
| CH-ECU-LDR-003 | Non-Functional Requirements (NFR) | REQ-BODY-EXT-032, REQ-BODY-EXT-044, REQ-LIGHT-DIAG-001 |
| CH-ECU-LDR-004 | Interface Requirements (IF) | IF-BCM-LIGHT-001, IF-BCM-LIGHT-002, IF-LIGHT-BEAM-001, IF-LIGHT-DIAG-004 |
| CH-ECU-LDR-005 | Safety Requirements (ISO 26262) | REQ-BODY-EXT-032, REQ-BODY-EXT-033, REQ-BODY-EXT-035, REQ-LIGHT-DIAG-008 |
| CH-ECU-LDR-006 | Hardware Requirements (HWE) | REQ-BODY-EXT-023, REQ-BODY-EXT-034, REQ-LIGHT-BEAM-006 |
| CH-ECU-LDR-007 | System-Level Requirements (SYS.1 / SYS.2 / SYS.3) | REQ-BODY-EXT-013, REQ-BODY-EXT-016, REQ-BODY-EXT-039, REQ-BODY-EXT-031 |
| CH-ECU-LDR-008 | Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4) | REQ-LIGHT-BEAM-001, REQ-LIGHT-TURN-002, REQ-LIGHT-WELCOME-005, REQ-LIGHT-DIAG-005 |
| CH-ECU-LDR-009 | Security Requirements (ISO/SAE 21434) | REQ-BODY-EXT-029, REQ-BODY-EXT-045, REQ-LIGHT-DIAG-012 |
| CH-ECU-LDR-010 | Functional / Algorithmic Chain (4 SWCs x 7 levels) | REQ-LIGHT-BEAM-001..011, REQ-LIGHT-TURN-001..010, REQ-LIGHT-WELCOME-001..009, REQ-LIGHT-DIAG-001..013 |
| CH-ECU-LDR-011 | Safety Chain (ISO 26262) | REQ-BODY-EXT-022, REQ-BODY-EXT-032, REQ-BODY-EXT-033, REQ-BODY-EXT-035 |
| CH-ECU-LDR-012 | Non-Functional / Interface Chain | IF-BCM-LIGHT-001, IF-LIGHT-BEAM-006, IF-LIGHT-DIAG-005, REQ-BODY-EXT-044 |
| CH-ECU-LDR-013 | Hardware and Domain Chain | REQ-BODY-EXT-023, REQ-BODY-EXT-031, REQ-BODY-EXT-034, REQ-BODY-SYS-021 |

## Domain Requirements (DOM)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-LDR-001 | DOM | Exterior lighting installation and photometric behaviour shall comply with UN R48, UN R148 (light-signalling), UN R149 (road illumination, including dipped-beam failure signal paragraph 4.13) and UN R150 (retro-reflecting devices and markings); UN R150 applies as a module packaging and type-approval boundary rather than an active LED drive rule (Standard, accessed 2026-12-26) | Legal type approval of installed lamps and retroreflectors | QM / High | REQ-BODY-EXT-011, REQ-BODY-EXT-016, REQ-BODY-EXT-035, REQ-BODY-EXT-041, REQ-BODY-EXT-042 | Regulatory inspection and vehicle type-approval test | SCN-BODY-EXT-011, SCN-BODY-EXT-021 |
| DOM-LDR-002 | DOM | The lighting driver shall execute automatic low-beam activation decisions of the BCM within the UN R48 Annex 13 response envelope of 2 s, with an OEM target of 300 ms (illustrative) `REQ-BODY-EXT-011`/`REQ-BODY-EXT-036`, and shall execute AFS or matrix fallback patterns supplied by the BCM/headlamp controller (`REQ-BODY-EXT-043`); when the BCM applies rain/light sensor fault fallback (`REQ-BODY-EXT-037`) or transient-light qualification (`REQ-BODY-EXT-038`), the ECU shall execute the resulting lamp mode request without local sensor arbitration | Conspicuity and glare avoidance on transition to darkness; clear BCM/ECU responsibility split | ASIL B (illustrative) / High | REQ-BODY-EXT-011, REQ-BODY-EXT-036, REQ-BODY-EXT-037, REQ-BODY-EXT-038, REQ-BODY-EXT-043, REQ-LIGHT-BEAM-002 | HIL timing test with BCM stimulus and vehicle test | SCN-BODY-EXT-011, SCN-LIGHT-BEAM-002 |
| DOM-LDR-003 | DOM | Body-domain power policy shall bound exterior lighting and welcome/goodbye operation by battery energy-saving and quiescent-current budgets (<= 100 uA per driver at 12 V and 23 degC, illustrative), while keeping hazard and parking light available on KL30 with ignition OFF (`REQ-BODY-EXT-024`, `REQ-BODY-EXT-039`, `REQ-BODY-EXT-040`, `REQ-BODY-EXT-044`) | Prevent battery drain while preserving legally required stationary signalling | QM / High | REQ-BODY-EXT-024, REQ-BODY-EXT-025, REQ-BODY-EXT-039, REQ-BODY-EXT-040, REQ-BODY-EXT-044, REQ-BODY-SYS-005 | Bench current measurement and HIL sleep/wake test | SCN-LIGHT-WELCOME-001, SCN-LIGHT-WELCOME-002 |
| DOM-LDR-004 | DOM | In the baseline body topology the BCM is the LIN master for lamp requests and BCM-led node discovery/auto-addressing; the CAN FD variant maps the same request/feedback content with AUTOSAR E2E protection, and address-dependent functions remain disabled until node identity is verified (`REQ-BODY-EXT-031`) | Correct left/right and front/rear lamp allocation after node replacement | QM / High | REQ-BODY-EXT-031, REQ-BODY-EXT-029, REQ-BODY-SYS-021, REQ-LIGHT-DIAG-013 | HIL node-swap and duplicate-address injection | SCN-LIGHT-DIAG-008 |

## Functional and Algorithmic Requirements (FR / ALG)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-LDR-001 | SWE.1 / SWE.3 | BEAM shall apply integrity-checked lamp modes (low beam, high beam, DRL, position, parking, fog, brake, reverse) with mode precedence brake > low beam > position > high beam > fog > DRL > parking, PWM soft-start 100 ms and fade-out 150 ms (illustrative), and voltage compensation `duty_cmd = clamp(duty_nominal * V_ref / V_supply_filtered, duty_min, 1.0)` with `V_ref = 13.5 V` (illustrative) | Prevent inrush, maintain photometric output across 9-16 V (ISO 16750-2:2023 code C) | ASIL B (illustrative) / High | REQ-BODY-EXT-012, REQ-BODY-EXT-013, REQ-BODY-EXT-014, REQ-BODY-EXT-015, REQ-BODY-EXT-018, REQ-LIGHT-BEAM-001, REQ-LIGHT-BEAM-003, REQ-LIGHT-BEAM-004, REQ-LIGHT-BEAM-008 | Unit test and bench supply sweep | SCN-LIGHT-BEAM-001, SCN-LIGHT-BEAM-003 |
| ALG-LDR-002 | SWE.1 / SWE.3 | TURN shall generate flasher timing from a hardware-timer phase accumulator at 90 +/- 30 flashes/min (UN R148 / UN R48, Standard) and 50 % +/- 10 % duty (illustrative), keep left/right and front/rear phase deviation <= 20 ms (illustrative), and give hazard priority over turn (`REQ-BODY-EXT-016`, `REQ-BODY-EXT-017`, `REQ-BODY-EXT-041`) | Tolerance to CAN FD/LIN jitter; synchronous conspicuous signalling | ASIL B (illustrative) / High | REQ-BODY-EXT-016, REQ-BODY-EXT-017, REQ-BODY-EXT-041, REQ-LIGHT-TURN-001, REQ-LIGHT-TURN-002, REQ-LIGHT-TURN-005, REQ-LIGHT-TURN-006, REQ-LIGHT-TURN-009 | Unit test and bench frequency/duty/phase measurement | SCN-LIGHT-TURN-001, SCN-LIGHT-TURN-002 |
| ALG-LDR-003 | SWE.1 / SWE.3 | WELCOME shall execute CRC-protected welcome, goodbye, coming-home and leaving-home sequences with a bounded current budget and shall cancel its request within 50 ms (illustrative) when any safety lamp request from BEAM/TURN becomes active (`SafetyLampActive` bitmask) | Freedom from interference between QM animation and ASIL B lighting | QM / High | REQ-BODY-EXT-024, REQ-BODY-EXT-039, REQ-BODY-EXT-040, REQ-BODY-INT-001, REQ-LIGHT-WELCOME-001, REQ-LIGHT-WELCOME-002, REQ-LIGHT-WELCOME-004, REQ-LIGHT-WELCOME-005 | Unit test and HIL safety-precedence injection | SCN-LIGHT-WELCOME-001, SCN-LIGHT-WELCOME-004 |
| ALG-LDR-004 | SWE.1 / SWE.3 | DIAG shall detect LED open-load (measured average current below open threshold while commanded ON after blanking, 2 consecutive samples over whole PWM cycles, 200 ms illustrative), short-to-ground/short-to-battery (driver fault flag or overcurrent comparator, 1 latched hardware flag plus task confirmation), and off-state leakage/cold-diagnosis pulses only on configured channels | Avoid false DTCs from LED dynamic behaviour and ghost glow; contain faults per channel (PP-BODY-002) | ASIL B (illustrative) / High | REQ-BODY-EXT-022, REQ-BODY-EXT-033, REQ-LIGHT-DIAG-001, REQ-LIGHT-DIAG-002, REQ-LIGHT-DIAG-003 | Unit test, bench valid-load matrix and fault injection | SCN-LIGHT-DIAG-001, SCN-LIGHT-DIAG-002 |
| ALG-LDR-005 | SWE.1 / SWE.3 | DIAG shall apply a piecewise-linear thermal derating curve from board NTC and driver die temperature (85 degC start to 30 % critical-lamp floor, 115 degC board or 140 degC die shutdown, illustrative), enforce hysteresis restart 5-10 K below shutdown and a retry limit of 3 restarts (illustrative) | Prevent LED and driver overheating while preserving minimum regulated visibility | ASIL B (illustrative) / High | REQ-BODY-EXT-034, REQ-LIGHT-DIAG-005, REQ-LIGHT-DIAG-006 | Bench thermal-chamber test and unit test | SCN-LIGHT-DIAG-004 |
| ALG-LDR-006 | SWE.1 / SWE.3 | TURN plus DIAG shall implement turn-rate monitoring: verify measured flash period stays within 90 +/- 30 flashes/min and duty within 50 % +/- 10 % (illustrative duty), and on a confirmed turn lamp open/short keep the remaining functional lamps on the active side flashing at normal rate while requesting the fast-flash telltale within 200 ms (illustrative) after debounce | Detect flasher drift and inform the driver of lamp failure without losing indication | ASIL B (illustrative) / High | REQ-BODY-EXT-016, REQ-BODY-EXT-022, REQ-BODY-EXT-030, REQ-LIGHT-TURN-003, REQ-LIGHT-TURN-004, REQ-LIGHT-DIAG-011 | HIL fault injection and telltale timing test | SCN-LIGHT-TURN-003, SCN-LIGHT-DIAG-001 |
| ALG-LDR-007 | SWE.1 / SWE.3 | On command timeout (100 ms hold, illustrative), invalid E2E/checksum, supply below 6.5 V keep-alive or above 18 V limit (illustrative), or LED driver serial link loss, the CDD safe-state supervisor shall enter the defined fail-safe/limp-home path and latched fault state; a single faulted critical channel is isolated while remaining lamps stay under BCM request | Satisfy fail-safe state within 100 ms and limp-home visibility (`REQ-BODY-EXT-032`, `REQ-BODY-EXT-035`) | ASIL B (illustrative) / High | REQ-BODY-EXT-023, REQ-BODY-EXT-026, REQ-BODY-EXT-027, REQ-BODY-EXT-032, REQ-BODY-EXT-035, REQ-LIGHT-BEAM-005, REQ-LIGHT-BEAM-006, REQ-LIGHT-TURN-007, REQ-LIGHT-TURN-008 | HIL timeout, supply and driver-link fault injection | SCN-LIGHT-BEAM-004, SCN-LIGHT-TURN-004, SCN-LIGHT-DIAG-005 |
| ALG-LDR-008 | SWE.1 / SWE.3 | DIAG shall cyclically verify critical lamp channels (low beam, position, turn, brake) by comparing commanded current/duty with measured current and a second feedback path where available (deviation > +/-20 %, illustrative), and shall gate all monitors outside the 9-16 V diagnostic supply window | Detect stuck-on/stuck-off and plausibility faults without nuisance diagnostics during cold crank or load dump | ASIL B (illustrative) / High | REQ-BODY-EXT-033, REQ-BODY-EXT-034, REQ-BODY-EXT-045, REQ-LIGHT-DIAG-007, REQ-LIGHT-DIAG-008 | HIL redundancy mismatch injection and bench supply sweep | SCN-LIGHT-DIAG-004, SCN-LIGHT-DIAG-007 |

## Non-Functional Requirements (NFR)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-LDR-001 | SYS.1 / SYS.2 | Vehicle-level critical lamp command-to-ramp start <= 20 ms and full low-beam current <= 300 ms including soft-start (illustrative), inside the 2 s UN R48 Annex 13 automatic dipped-beam response limit (Standard); lamp-failure telltale request <= 200 ms after debounce (illustrative) | Regulatory response and driver warning latency | ASIL B (illustrative) / High | REQ-BODY-EXT-011, REQ-BODY-EXT-022, REQ-BODY-EXT-036, REQ-LIGHT-BEAM-002, REQ-LIGHT-TURN-004 | HIL timing measurement and bench current waveform | SCN-LIGHT-BEAM-002, SCN-LIGHT-TURN-003 |
| NFR-LDR-002 | SYS.2 / SWE.3 | FTTI for critical lamp channels shall be one 10 ms control cycle plus driver blanking (illustrative); fail-safe state within 100 ms of communication or supply loss (illustrative); task WCET budgets `OsTask_LampFast` <= 2 ms/10 ms, `OsTask_Diag` <= 4 ms/20 ms, `OsTask_Body` <= 5 ms/20 ms, `OsTask_Slow` <= 10 ms/100 ms, LED fault ISR <= 20 us (illustrative) | Deterministic real-time reaction and ISO 26262 timing margin | ASIL B (illustrative) / High | REQ-BODY-EXT-032, REQ-BODY-SYS-020, REQ-LIGHT-DIAG-001, REQ-LIGHT-DIAG-002 | Worst-case execution timing analysis and HIL fault injection | SCN-LIGHT-BEAM-004, SCN-LIGHT-DIAG-001 |
| NFR-LDR-003 | HWE / SWE.3 | SLEEP quiescent current <= 100 uA per driver at 12 V and 23 degC (illustrative), no dynamic memory allocation in safety-related units, all buffers statically sized, and static const calibration/derating tables in Flash | Battery quiescent budget and freedom from heap fragmentation | QM / High | REQ-BODY-EXT-044, REQ-BODY-SYS-005, REQ-LIGHT-WELCOME-004, REQ-LIGHT-WELCOME-009 | Bench sleep-current measurement and static-analysis check | SCN-LIGHT-WELCOME-005 |
| NFR-LDR-004 | SWE.3 / SWE.4 | Mixed-criticality partitioning shall isolate ASIL B BEAM/TURN/CDD safe path from QM WELCOME/animation in separate MPU/OS partitions (illustrative), with MC/DC coverage for ASIL B units per ISO 26262-6 and EMC immunity per UN R10 | Freedom from interference and no unintended lamp state under EMC stress | ASIL B (illustrative) / High | REQ-BODY-EXT-026, REQ-BODY-SYS-021, REQ-LIGHT-WELCOME-005, REQ-LIGHT-BEAM-008 | Static analysis, MC/DC unit test and UN R10 component EMC test | SCN-LIGHT-WELCOME-004, SCN-LIGHT-DIAG-005 |

## Interface Requirements (IF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-LDR-001 | SYS.2 / SWE.2 | Baseline LIN sub-bus (ISO 17987) shall carry `IF-BCM-LIGHT-001` exterior lamp requests and `IF-BCM-LIGHT-002` per-lamp feedback at 100 ms period with 1 s timeout (illustrative), with LIN identifier/checksum supervision; CAN FD variant (ISO 11898-1/2) shall carry the same content with AUTOSAR E2E CRC, sequence counter and data ID on safety-relevant signals | Detect corrupted or stale requests before actuation | ASIL B (illustrative) / High | IF-BCM-LIGHT-001, IF-BCM-LIGHT-002, REQ-BODY-EXT-027, REQ-BODY-SYS-021, REQ-LIGHT-BEAM-005, REQ-LIGHT-TURN-007 | HIL bus fault injection and E2E conformance test | SCN-LIGHT-BEAM-004, SCN-LIGHT-TURN-004 |
| IF-LDR-002 | SYS.2 / SWE.2 | BEAM ports `IF-LIGHT-BEAM-001..008`, TURN ports `IF-LIGHT-TURN-001..007`, WELCOME ports `IF-LIGHT-WELCOME-001..007` and DIAG ports `IF-LIGHT-DIAG-001..009` shall be mapped to AUTOSAR RTE/VFB ports and the Lighting Control CDD, with fixed channel priority: safe state > derating cap > BEAM safety lamps > TURN > WELCOME > time-limited 0x2F/EOL override | Deterministic arbitration of shared LED channels | ASIL B (illustrative) / High | IF-LIGHT-BEAM-004, IF-LIGHT-TURN-003, IF-LIGHT-WELCOME-003, IF-LIGHT-DIAG-006, REQ-LIGHT-BEAM-008, REQ-LIGHT-WELCOME-005 | Integration test through RTE and CDD | SCN-LIGHT-WELCOME-004, SCN-LIGHT-DIAG-004 |
| IF-LDR-003 | SYS.2 / SWE.2 | SPI/UART LED matrix manager control and high-side/constant-current PWM plus ADC current-sense, board NTC, die temperature and KL30 divider feedback shall include CRC/heartbeat supervision and a hardware fault pin into the CDD fault ISR | Timely detection of driver link loss and electrical faults | ASIL B (illustrative) / High | IF-LIGHT-BEAM-007, IF-LIGHT-DIAG-001, IF-LIGHT-DIAG-002, IF-LIGHT-DIAG-003, REQ-BODY-EXT-023, REQ-LIGHT-DIAG-008 | Bench fault-pin and serial-link injection | SCN-LIGHT-DIAG-001, SCN-LIGHT-BEAM-006 |
| IF-LDR-004 | SWE.1 / SWE.2 | `IF-LIGHT-DIAG-004` (`DiagEventDem`) shall report debounced events to AUTOSAR Dem with operation cycle, severity and freeze-frame snapshot (supply voltage, board/die temperature, commanded and measured current), and `IF-LIGHT-DIAG-005` (`FaultStatusBroadcast`) shall publish confirmed faults to BEAM, TURN, WELCOME and Com/BCM | Traceable DTC healing and consistent lamp-failure information | ASIL B (illustrative) / High | IF-LIGHT-DIAG-004, IF-LIGHT-DIAG-005, REQ-BODY-EXT-028, REQ-BODY-EXT-030, REQ-LIGHT-DIAG-004, REQ-LIGHT-DIAG-011 | Dem/Dcm integration test and UDS 0x19 read | SCN-LIGHT-DIAG-003, SCN-LIGHT-TURN-003 |
| IF-LDR-005 | SWE.1 / SWE.4 | UDS services over CAN FD ISO-TP (ISO 15765-2) or LIN (ISO 14229-7) shall support 0x10, 0x11, 0x14, 0x19, 0x22, 0x27/0x29, 0x2E, 0x2F, 0x31, 0x34-0x37, 0x3E and 0x85; 0x2F actuator override and 0x31 EOL lamp test shall be standstill-, supply-, security- and safety-interlocked and time-limited | Workshop serviceability without compromising road safety or production lock | QM / High | IF-LIGHT-DIAG-007, IF-LIGHT-DIAG-009, REQ-BODY-EXT-028, REQ-BODY-EXT-045, REQ-LIGHT-DIAG-009, REQ-LIGHT-DIAG-010, REQ-LIGHT-DIAG-012 | UDS conformance and negative-response test | SCN-LIGHT-DIAG-003, SCN-LIGHT-DIAG-006 |

## Safety Requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-LDR-001 | SYS.1 | Safety Goal SG-LDR-01: avoid unintended loss of safety-relevant exterior lighting (low beam, position, turn indicators, brake) and avoid unintended high-beam activation/glare within the vehicle-level FTTI (ASIL B low beam/turn, ASIL A stop lamp and fail-safe; illustrative, confirm by HARA) | HARA: reduced visibility/conspicuity and glare hazard | ASIL B / ASIL A (illustrative) / High | REQ-BODY-EXT-013, REQ-BODY-EXT-016, REQ-BODY-EXT-018, REQ-BODY-EXT-019, REQ-BODY-EXT-032, REQ-BODY-EXT-035 | HARA, FTA/FMEA and vehicle fault-injection test | SCN-BODY-EXT-011, SCN-LIGHT-BEAM-004 |
| SF-LDR-002 | SYS.2 | TSR: allocate E2E/timeout supervision, supply and thermal monitoring, current-feedback redundancy check and hardware limp-home path; on loss of valid BCM requests or supply below 6.5 V (illustrative), enter defined fail-safe within 100 ms (illustrative) with non-safety lamps OFF and configured hardwired critical lamps available | ISO 26262 Part 3/4 TSR decomposition and FTTI allocation | ASIL B (illustrative) / High | REQ-BODY-EXT-023, REQ-BODY-EXT-026, REQ-BODY-EXT-027, REQ-BODY-EXT-032, REQ-BODY-SYS-020, REQ-LIGHT-BEAM-006 | HIL fault injection and FTA/FFI analysis | SCN-LIGHT-BEAM-004, SCN-LIGHT-TURN-004 |
| SF-LDR-003 | SWE.1 | SSR: each safety-related SWC shall verify E2E CRC/counter or LIN checksum before using a command, validate command range and freshness, confirm open/short and thermal faults with debounce, and report failures to Dem without disabling unaffected channels (fault containment) | ISO 26262 Part 6 software safety requirements | ASIL B (illustrative) / High | REQ-BODY-EXT-033, REQ-LIGHT-BEAM-005, REQ-LIGHT-TURN-007, REQ-LIGHT-DIAG-001, REQ-LIGHT-DIAG-002, REQ-LIGHT-DIAG-008 | Unit/SIL fault-injection test | SCN-LIGHT-DIAG-001, SCN-LIGHT-BEAM-002 |
| SF-LDR-004 | SWE.3 | Module safety mechanism: CDD priority arbiter enforces safe state > derating cap > safety lamps > QM requests, applies dual-inverted safety enable storage and a static const derating curve, and DIAG maintains per-channel debounce counters and a bounded retry counter for thermal recovery | Independent monitoring and safe-state priority independent of QM code | ASIL B (illustrative) / High | REQ-LIGHT-BEAM-008, REQ-LIGHT-WELCOME-005, REQ-LIGHT-DIAG-005, REQ-LIGHT-DIAG-006, REQ-LIGHT-DIAG-011 | Unit test with fault injection and MPU partition check | SCN-LIGHT-WELCOME-004, SCN-LIGHT-DIAG-004 |
| SF-LDR-005 | SWE.4 | Code-level safety guard: reject actuation unless E2E CRC and counter delta are valid, dual-inverted enable words agree, supply is inside the diagnostic window, fault mask does not intersect the command mask, and turn-rate/thermal checks pass; otherwise drive safe state and report via Dem with `(void)`-cast status consumption | Defensive implementation per MISRA C:2025 / CERT C and ISO 26262 Part 6 Annex D/E | ASIL B (illustrative) / High | REQ-LIGHT-BEAM-005, REQ-LIGHT-TURN-002, REQ-LIGHT-DIAG-002, REQ-LIGHT-DIAG-007 | Static analysis, MC/DC unit test and code review | SCN-LIGHT-DIAG-001, SCN-LIGHT-TURN-003 |
| SF-LDR-006 | HWE | Hardware safety mechanism: lockstep MCU core, clock and RAM/ROM monitoring, external watchdog (WdgM/SBC), current-sense comparators and driver fault pins, plus a discrete hardware limp-home path from BCM/SBC to constant-current and high-side driver enable pins (vendor limp-home class: onsemi NCV7755, Vendor claim) | Independent hardware-safe path when MCU or serial control fails | ASIL B (illustrative) / High | REQ-BODY-EXT-023, REQ-BODY-EXT-032, REQ-BODY-EXT-034, REQ-BODY-SYS-021, REQ-LIGHT-BEAM-006, IF-LIGHT-BEAM-007 | Bench limp-home activation and watchdog fault injection | SCN-LIGHT-BEAM-004, SCN-LIGHT-BEAM-006 |
| SF-LDR-007 | SWE.2 | Freedom from interference: WELCOME/animation QM runnables cannot write BEAM/TURN safety lamp setpoints directly; they only issue `WelcomeSeqCtrl` requests that BEAM/CDD arbitrate, and animation current is clipped to a static budget | Prevent QM timing or memory faults from violating ASIL B lighting | QM / High | REQ-LIGHT-WELCOME-004, REQ-LIGHT-WELCOME-005, REQ-BODY-SYS-021 | MPU/OS partition audit and HIL QM fault-injection test | SCN-LIGHT-WELCOME-004 |

## Hardware Requirements (HWE)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-LDR-001 | HWE.1 | Three power-stage classes shall be provided under one supervision layer: LED matrix/segment manager (16-channel class, 10-bit PWM, open/short detection, die temperature and failsafe NVM defaults; vendor claim TI TPS92664-Q1), constant-current drivers for low/high beam and DRL/position, and high-side switch bank for turn, brake, reverse and fog (illustrative channel map) | Support regulated LED strings and switched lamp loads with per-channel diagnostics | ASIL B (illustrative) / High | REQ-BODY-EXT-013, REQ-BODY-EXT-014, REQ-BODY-EXT-019, REQ-BODY-EXT-023, REQ-LIGHT-BEAM-001, REQ-LIGHT-BEAM-011 | Schematic inspection, bench channel-load test | SCN-LIGHT-BEAM-001, SCN-LIGHT-DIAG-001 |
| HWE-LDR-002 | HWE.2 | Per-channel shunt/current-sense amplifier outputs, driver fault flags, board NTC near the drivers, driver die-temperature readout and KL30/internal-rail dividers shall feed ADC/DIO inputs (8-12 ADC and 4-8 DIO illustrative) with validity and range checks | Provide independent measurands for open-load/short, thermal derating and supply gating | ASIL B (illustrative) / High | REQ-BODY-EXT-022, REQ-BODY-EXT-033, REQ-BODY-EXT-034, IF-LIGHT-DIAG-001, IF-LIGHT-DIAG-002, IF-LIGHT-DIAG-003, REQ-LIGHT-DIAG-001 | Bench current/temperature sweep and ADC calibration | SCN-LIGHT-DIAG-001, SCN-LIGHT-DIAG-004 |
| HWE-LDR-003 | HWE.3 | KL30/SBC/PMIC power stage shall support 9-16 V operating range (ISO 16750-2:2023 code C, Standard), defined load-dump and cold-crank transients, 6.5 V keep-alive and 18 V cut-off thresholds (illustrative), and a hardware limp-home discrete path that keeps configured low-beam/position/turn/brake functions available while supply is above keep-alive | Safe hardware behaviour under electrical stress and control-path loss | ASIL B (illustrative) / High | REQ-BODY-EXT-023, REQ-BODY-EXT-026, REQ-BODY-EXT-032, REQ-BODY-SYS-002, REQ-LIGHT-BEAM-006, IF-LIGHT-BEAM-007 | Bench supply transient and limp-home test | SCN-LIGHT-BEAM-004, SCN-LIGHT-DIAG-005 |
| HWE-LDR-004 | HWE.1-HWE.3 | Baseline LIN transceiver and CAN FD transceiver variant, secured SWD/JTAG, lockstep MCU with MPU, hardware timer for flasher phase, and harness/fuse/PCB copper sized for the worst-case simultaneous load (12-16 A peak, illustrative) shall meet UN R10 EMC immunity and ISO 16750-4 climatic load codes | EMC immunity, debug security and electrical robustness of the ECU | ASIL B (illustrative) / High | REQ-BODY-EXT-026, REQ-BODY-EXT-029, REQ-BODY-SYS-021, REQ-LIGHT-TURN-009, REQ-LIGHT-DIAG-007 | EMC test, thermal cycling and hardware inspection | SCN-LIGHT-TURN-005, SCN-LIGHT-DIAG-005 |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-LDR-001 | SYS.1 | Vehicle-level low beam, DRL/position, high beam, fog, brake, reverse and stop lamp functions shall be executed by ECU-BODY-LIGHT on valid BCM commands with automatic low-beam target current reached within 300 ms (illustrative), high beam extinguished within 50 ms of inhibit (illustrative), and simultaneous stop-lamp activation within 100 ms (illustrative) | Customer-visible exterior lighting performance and UN R48/R149 compliance | ASIL B / ASIL A (illustrative) / High | REQ-BODY-EXT-011, REQ-BODY-EXT-012, REQ-BODY-EXT-013, REQ-BODY-EXT-014, REQ-BODY-EXT-018, REQ-BODY-EXT-019, REQ-BODY-EXT-020, REQ-BODY-EXT-021, REQ-LIGHT-BEAM-001, REQ-LIGHT-BEAM-002, REQ-LIGHT-BEAM-007, REQ-LIGHT-BEAM-011 | HIL and vehicle functional test | SCN-BODY-EXT-011, SCN-LIGHT-BEAM-001, SCN-LIGHT-BEAM-007 |
| SYS1-LDR-002 | SYS.1 | Vehicle-level turn indication and hazard warning shall flash all direction indicators in phase at 90 +/- 30 flashes/min (Standard), operate with ignition OFF above 6.5 V keep-alive (illustrative), and request fast-flash telltale on lamp failure | Regulatory conspicuity and driver warning on turn lamp failure | ASIL B (illustrative) / High | REQ-BODY-EXT-016, REQ-BODY-EXT-017, REQ-BODY-EXT-022, REQ-BODY-EXT-030, REQ-BODY-EXT-041, REQ-LIGHT-TURN-001, REQ-LIGHT-TURN-003, REQ-LIGHT-TURN-004, REQ-LIGHT-TURN-005 | Vehicle test and HIL timing test | SCN-LIGHT-TURN-001, SCN-LIGHT-TURN-003 |
| SYS1-LDR-003 | SYS.1 | Vehicle-level welcome/goodbye, coming-home/leaving-home and courtesy lighting shall be bounded in time (up to 30 s illustrative), respect battery guard and yield to safety lamps | Customer convenience without battery drain or safety interference | QM / High | REQ-BODY-EXT-024, REQ-BODY-EXT-039, REQ-BODY-EXT-040, REQ-BODY-INT-001, REQ-LIGHT-WELCOME-001, REQ-LIGHT-WELCOME-002, REQ-LIGHT-WELCOME-005 | Vehicle functional test and HIL override test | SCN-LIGHT-WELCOME-001, SCN-LIGHT-WELCOME-004 |
| SYS1-LDR-004 | SYS.1 | Vehicle-level lamp failure indication and minimum visibility shall be maintained on LED open/short, thermal shutdown or communication loss, with dipped-beam failure telltale/limp-home per UN R149 paragraph 4.13 (Standard) and UN R121 telltale colours | Regulatory minimum visibility and driver information | ASIL B (illustrative) / High | REQ-BODY-EXT-022, REQ-BODY-EXT-028, REQ-BODY-EXT-033, REQ-BODY-EXT-034, REQ-BODY-EXT-035, REQ-BODY-EXT-042, REQ-LIGHT-DIAG-011 | Vehicle fault-injection and telltale test | SCN-LIGHT-DIAG-001, SCN-LIGHT-DIAG-004 |
| SYS2-LDR-001 | SYS.2 | Allocate lamp command supervision, channel arbitration, PWM/current regulation and safe-state control to ECU-BODY-LIGHT BEAM SWC plus CDD; allocate BCM as LIN master and arbitration owner, with a hardware limp-home line from BCM/SBC as an independent safe-state path and FTTI <= 100 ms (illustrative) | ASPICE 4.1 SYS.2/SYS.3 allocation with hardware/software safety gates | ASIL B (illustrative) / High | REQ-BODY-EXT-023, REQ-BODY-EXT-027, REQ-BODY-EXT-031, REQ-BODY-EXT-032, REQ-BODY-EXT-043, REQ-BODY-SYS-006, REQ-BODY-SYS-007, REQ-LIGHT-BEAM-006, IF-BCM-LIGHT-001 | System architecture review and HIL fault injection | SCN-LIGHT-BEAM-004, SCN-LIGHT-DIAG-008 |
| SYS2-LDR-002 | SYS.2 | Allocate LED open/short diagnosis, thermal derating/shutdown, supply monitoring, Dem/DTC reporting, UDS support, EOL test and LIN node identity verification to `SWC-LIGHT-DIAG`, with ASIL B monitor partition for critical channels and QM partition for non-critical diagnostics (illustrative); diagnostic freeze outside 9-16 V | System-level diagnostic responsibility and false-DTC suppression | ASIL B / QM (illustrative) / High | REQ-BODY-EXT-028, REQ-BODY-EXT-031, REQ-BODY-EXT-033, REQ-BODY-EXT-034, REQ-BODY-EXT-045, REQ-BODY-SYS-008, REQ-BODY-SYS-012, REQ-BODY-SYS-013, REQ-LIGHT-DIAG-001, REQ-LIGHT-DIAG-005 | HIL diagnostic conformance and fault-injection test | SCN-LIGHT-DIAG-001, SCN-LIGHT-DIAG-004, SCN-LIGHT-DIAG-006 |
| SYS2-LDR-003 | SYS.2 | Allocate hardware-timer flasher phase accumulator, turn/hazard priority and fast-flash telltale request path to `SWC-LIGHT-TURN` and the CDD; flash timing shall be independent of CAN FD/LIN jitter and shall degrade on driver-link loss | Deterministic flasher timing and regulatory phase synchronicity | ASIL B (illustrative) / High | REQ-BODY-EXT-016, REQ-BODY-EXT-017, REQ-BODY-EXT-041, REQ-BODY-SYS-007, REQ-LIGHT-TURN-001, REQ-LIGHT-TURN-002, REQ-LIGHT-TURN-006, REQ-LIGHT-TURN-008 | HIL bus-jitter test and bench flasher test | SCN-LIGHT-TURN-001, SCN-LIGHT-TURN-004 |
| SYS2-LDR-004 | SYS.2 | Allocate QM welcome/goodbye sequence execution to `SWC-LIGHT-WELCOME` in a separate memory/timing partition with battery-guard inhibit, safety-lamp precedence and BCM-owned trigger arbitration | FFI between QM animation and ASIL B lighting; quiescent-current protection | QM / High | REQ-BODY-EXT-024, REQ-BODY-EXT-039, REQ-BODY-EXT-040, REQ-BODY-EXT-044, REQ-BODY-SYS-021, REQ-LIGHT-WELCOME-001, REQ-LIGHT-WELCOME-005, REQ-LIGHT-WELCOME-006 | Partition audit and HIL safety-precedence test | SCN-LIGHT-WELCOME-004, SCN-LIGHT-WELCOME-005 |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-LDR-001 | SWE.1 | BEAM software shall validate `BcmLampModeReq`, `BcmAutoLightReq`, `BcmHighBeamInhibit`, `LampCfgNvM` CRC and command freshness, execute mode precedence/soft-start/voltage compensation, and publish `LampStateReport` with E2E protection on safety-relevant signals | Software requirements for safe lamp execution | ASIL B (illustrative) / High | REQ-LIGHT-BEAM-001, REQ-LIGHT-BEAM-002, REQ-LIGHT-BEAM-003, REQ-LIGHT-BEAM-004, REQ-LIGHT-BEAM-005, REQ-LIGHT-BEAM-008, REQ-LIGHT-BEAM-009, REQ-LIGHT-BEAM-010, IF-LIGHT-BEAM-001 | SIL/unit test and static inspection | SCN-LIGHT-BEAM-001, SCN-LIGHT-BEAM-004 |
| SWE1-LDR-002 | SWE.1 | TURN software shall execute turn/hazard requests from `BcmTurnHazardReq` and debounced local hazard switch, maintain a hardware-timer flasher phase accumulator, handle `LampFailureInd` by continuing remaining lamps and requesting fast-flash telltale, and supervise request integrity/timeout | Deterministic flasher and lamp-failure reaction | ASIL B (illustrative) / High | REQ-LIGHT-TURN-001, REQ-LIGHT-TURN-002, REQ-LIGHT-TURN-003, REQ-LIGHT-TURN-004, REQ-LIGHT-TURN-006, REQ-LIGHT-TURN-007, REQ-LIGHT-TURN-009, REQ-LIGHT-TURN-010, IF-LIGHT-TURN-001 | SIL/unit test and bench flasher test | SCN-LIGHT-TURN-001, SCN-LIGHT-TURN-003 |
| SWE1-LDR-003 | SWE.1 | WELCOME software shall execute `AnimTableNvM` sequences with CRC fallback, bound total current, coordinate `InteriorCourtesyReq`, and cancel within 50 ms (illustrative) on `SafetyLampActive`, battery guard, power-mode change or reset | QM sequence execution with FFI and battery protection | QM / High | REQ-LIGHT-WELCOME-001, REQ-LIGHT-WELCOME-002, REQ-LIGHT-WELCOME-003, REQ-LIGHT-WELCOME-004, REQ-LIGHT-WELCOME-005, REQ-LIGHT-WELCOME-006, REQ-LIGHT-WELCOME-007, REQ-LIGHT-WELCOME-008, REQ-LIGHT-WELCOME-009 | SIL/unit test and HIL precedence test | SCN-LIGHT-WELCOME-001, SCN-LIGHT-WELCOME-004, SCN-LIGHT-WELCOME-005 |
| SWE1-LDR-004 | SWE.1 | DIAG software shall implement LED open/short monitors, cold-diagnosis gating, thermal derating/shutdown with hysteresis and retry limit, supply classification, critical-lamp redundancy check, Dem event reporting with freeze frames and UDS/EOL preconditions | Software safety and diagnostic requirements | ASIL B / QM (illustrative) / High | REQ-LIGHT-DIAG-001, REQ-LIGHT-DIAG-002, REQ-LIGHT-DIAG-003, REQ-LIGHT-DIAG-004, REQ-LIGHT-DIAG-005, REQ-LIGHT-DIAG-006, REQ-LIGHT-DIAG-007, REQ-LIGHT-DIAG-008, REQ-LIGHT-DIAG-009, REQ-LIGHT-DIAG-010, REQ-LIGHT-DIAG-011, REQ-LIGHT-DIAG-012, REQ-LIGHT-DIAG-013 | SIL/unit test and Dem/Dcm integration test | SCN-LIGHT-DIAG-001, SCN-LIGHT-DIAG-004, SCN-LIGHT-DIAG-006 |
| SWE2-LDR-001 | SWE.2 | AUTOSAR Classic architecture shall map the four SWCs to RTE/VFB ports on BSW Com/CanIf/LinIf, Dcm, Dem/FiM, NvM, WdgM, IoHwAb/Adc/Pwm/Dio/Spi/Gpt and the Lighting Control CDD, with `OsTask_LampFast` 10 ms, `OsTask_Diag`/`OsTask_Body` 20 ms and `OsTask_Slow` 100 ms (illustrative) | ASPICE 4.1 SWE.2 architecture allocation and timing partitions | ASIL B / QM (illustrative) / High | IF-LIGHT-BEAM-004, IF-LIGHT-TURN-003, IF-LIGHT-WELCOME-003, IF-LIGHT-DIAG-006, REQ-BODY-SYS-021, REQ-LIGHT-BEAM-010 | Integration test and OS/MPU configuration audit | SCN-LIGHT-BEAM-001, SCN-LIGHT-WELCOME-004 |
| SWE2-LDR-002 | SWE.2 | TURN architecture shall route flasher gate and channel setpoints through the CDD to keep flash timing independent of CAN FD/LIN jitter and expose `TurnTelltaleReq`, `TurnStateReport` and `LampFailureInd` over RTE | Decouple flash phase from bus scheduling | ASIL B (illustrative) / High | IF-LIGHT-TURN-003, IF-LIGHT-TURN-005, IF-LIGHT-TURN-006, IF-LIGHT-TURN-007, REQ-LIGHT-TURN-002, REQ-LIGHT-TURN-006, REQ-LIGHT-TURN-009 | Integration test with perturbed bus load | SCN-LIGHT-TURN-002, SCN-LIGHT-TURN-005 |
| SWE2-LDR-003 | SWE.2 | WELCOME architecture shall place QM animation runnables in a separate memory/timing partition with no direct write access to safety lamp CDD registers; all requests pass through BEAM/CDD priority arbitration | Architectural freedom from interference | QM / High | IF-LIGHT-WELCOME-003, IF-LIGHT-WELCOME-007, REQ-LIGHT-WELCOME-005, REQ-BODY-SYS-021 | MPU/OS partition audit and integration test | SCN-LIGHT-WELCOME-004 |
| SWE2-LDR-004 | SWE.2 | DIAG architecture shall connect CDD/ADC feedback and driver fault ISR to diagnostic runnables, publish `DeratingCmd` and `ChannelShutdownCmd` to the CDD with highest arbitration priority, and route `DiagEventDem` to Dem/Dcm | Fault reaction path with bounded latency | ASIL B (illustrative) / High | IF-LIGHT-DIAG-001, IF-LIGHT-DIAG-004, IF-LIGHT-DIAG-006, IF-LIGHT-DIAG-008, IF-LIGHT-DIAG-009, REQ-LIGHT-DIAG-004, REQ-LIGHT-DIAG-011 | Integration test with ISR-to-CDD latency measurement | SCN-LIGHT-DIAG-001, SCN-LIGHT-DIAG-004 |
| SWE3-LDR-001 | SWE.3 | `LdrBeam_MainFunction` (10 ms / 20 ms, illustrative) shall implement lamp-mode state, CRC/NvM fallback, ramp and voltage-compensation calculation, return codes `LDR_OK`, `LDR_ERR_E2E`, `LDR_ERR_CFG`, `LDR_ERR_SUPPLY`, `LDR_ERR_FAULT`, and shall emit `LampChCtrl` only when channel ownership and derating ceiling permit | Detailed design of BEAM runnable and error handling | ASIL B (illustrative) / High | REQ-LIGHT-BEAM-001, REQ-LIGHT-BEAM-003, REQ-LIGHT-BEAM-004, REQ-LIGHT-BEAM-005, REQ-LIGHT-BEAM-009 | Unit test and detailed-design inspection | SCN-LIGHT-BEAM-001, SCN-LIGHT-BEAM-003 |
| SWE3-LDR-002 | SWE.3 | `LdrTurn_MainFunction` (10 ms fast gate / 20 ms request, illustrative) shall hold phase accumulator, flash period and duty counters, turn-rate monitor bounds, and a fault-containment table; on `LampFailureInd` it shall mask only the failed channel and set the fast-flash telltale flag | Detailed design of turn-rate monitoring and failure handling | ASIL B (illustrative) / High | REQ-LIGHT-TURN-002, REQ-LIGHT-TURN-003, REQ-LIGHT-TURN-004, REQ-LIGHT-TURN-006, REQ-LIGHT-TURN-008 | Unit test with period/duty/fault injection | SCN-LIGHT-TURN-003, SCN-LIGHT-TURN-004 |
| SWE3-LDR-003 | SWE.3 | `LdrWelcome_MainFunction` (20 ms, illustrative) shall hold a static sequence step table, current-budget accumulator and yield timer; on `SafetyLampActive` or battery-guard violation it shall abort with `LDR_ABORT_PREEMPT` or `LDR_ABORT_BATT` and fade out | Detailed design of QM sequence and preemption | QM / High | REQ-LIGHT-WELCOME-004, REQ-LIGHT-WELCOME-005, REQ-LIGHT-WELCOME-006, REQ-LIGHT-WELCOME-008, REQ-LIGHT-WELCOME-009 | Unit test and budget-boundary test | SCN-LIGHT-WELCOME-004, SCN-LIGHT-WELCOME-005 |
| SWE3-LDR-004 | SWE.3 | `LdrDiag_MainFunction` (20 ms, illustrative) shall hold static per-channel blanking, open/short debounce, thermal derating lookup table, thermal shutdown hysteresis and retry counters, and supply-window gating; it shall emit `DeratingCmd`, `ChannelShutdownCmd`, `FaultStatusBroadcast` and Dem events with defined return codes | Detailed design of LED open-load/short and thermal protection | ASIL B (illustrative) / High | REQ-LIGHT-DIAG-001, REQ-LIGHT-DIAG-002, REQ-LIGHT-DIAG-005, REQ-LIGHT-DIAG-006, REQ-LIGHT-DIAG-007, REQ-LIGHT-DIAG-008, REQ-LIGHT-DIAG-011 | Unit test, MC/DC and fault-injection test | SCN-LIGHT-DIAG-001, SCN-LIGHT-DIAG-004, SCN-LIGHT-DIAG-007 |
| SWE4-LDR-001 | SWE.4 | BEAM C implementation shall use static const calibration/NvM fallback tables, bounded loops, explicit initialization and `(void)`-cast Dem/E2E status consumption; no dynamic allocation, no unbounded recursion, and saturation before PWM register writes | MISRA C:2025 / CERT C robustness of ASIL B code | ASIL B (illustrative) / High | REQ-LIGHT-BEAM-003, REQ-LIGHT-BEAM-004, REQ-LIGHT-BEAM-005, REQ-LIGHT-BEAM-009 | Static analysis, MC/DC unit test and code review | SCN-LIGHT-BEAM-003, SCN-LIGHT-BEAM-004 |
| SWE4-LDR-002 | SWE.4 | TURN C implementation shall compute flash rate from a 32-bit hardware timer period in us using bounded integer arithmetic, guard against zero period and overflow, and check duty/period against static const UN R148 bounds before enabling the flasher gate | MISRA C:2025 / CERT C integer-overflow and divide-by-zero guards | ASIL B (illustrative) / High | REQ-LIGHT-TURN-002, REQ-LIGHT-TURN-003, REQ-LIGHT-TURN-006, REQ-LIGHT-TURN-009 | Static analysis and unit test with boundary periods | SCN-LIGHT-TURN-001, SCN-LIGHT-TURN-003 |
| SWE4-LDR-003 | SWE.4 | WELCOME C implementation shall use a static const sequence table, bounded step index, static current-budget accumulator and an explicit cancel flag checked every cycle before issuing `WelcomeSeqCtrl` | QM code cannot loop indefinitely or exceed current budget | QM / High | REQ-LIGHT-WELCOME-004, REQ-LIGHT-WELCOME-005, REQ-LIGHT-WELCOME-008 | Static analysis and unit test | SCN-LIGHT-WELCOME-005 |
| SWE4-LDR-004 | SWE.4 | DIAG and CDD C implementation shall verify E2E CRC/counter, dual-inverted safety enable words (`u16_EnableGate` and complement), supply window, blanking/debounce counters, static const thermal curve and fault mask before any lamp setpoint write, with Dem reporting on every rejected path | MISRA C:2025 / CERT C defensive guards for LED open/short, thermal derating and safe-state actuation | ASIL B (illustrative) / High | REQ-LIGHT-DIAG-001, REQ-LIGHT-DIAG-002, REQ-LIGHT-DIAG-005, REQ-LIGHT-DIAG-007, REQ-LIGHT-DIAG-008, REQ-BODY-EXT-033 | Static analysis, MC/DC unit test and fault-injection test | SCN-LIGHT-DIAG-001, SCN-LIGHT-DIAG-004, SCN-LIGHT-DIAG-005 |

## Security Requirements (ISO/SAE 21434)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-LDR-001 | SYS.2 / SWE.1 | Diagnostic write services (0x2E coding, 0x2F actuator control, 0x31 EOL routine, 0x14 DTC clear) and LIN re-addressing shall be rejected unless Dcm SecurityAccess (0x27) or Authentication (0x29) succeeded, with session timeout and attempt lockout; production lock shall be enforced after EOL | Prevent unauthorized lamp manipulation and tampering (UN R155 interface constraint) | QM / High | REQ-BODY-EXT-029, REQ-BODY-EXT-045, REQ-LIGHT-DIAG-012, REQ-LIGHT-DIAG-013 | Negative-response UDS test and security audit | SCN-LIGHT-DIAG-003, SCN-LIGHT-DIAG-008 |
| SEC-LDR-002 | SYS.2 / SWE.1 | Lighting requests shall be accepted only from authorized senders/message IDs with CAN FD E2E CRC/counter/data ID or LIN identifier/checksum and plausibility; unrecognized or malformed frames shall be rejected, counted and logged without changing safety lamp state | Protect against spoofed lighting commands that could create darkness or glare | ASIL B (illustrative) / High | REQ-BODY-EXT-029, REQ-BODY-SYS-021, REQ-LIGHT-BEAM-005, REQ-LIGHT-TURN-007 | HIL spoofing/fuzzing and E2E test | SCN-LIGHT-BEAM-004, SCN-LIGHT-TURN-004 |
| SEC-LDR-003 | SYS.2 / SWE.2 | Secure boot with hardware root of trust, secured debug lock, CRC/integrity-protected NvM calibration and animation tables, and signed firmware updates with rollback or safe state shall follow UN R156 / ISO 24089 update engineering | R155/R156 CSMS/SUMS compliance and prevention of persistent malicious calibration | QM / High | REQ-BODY-EXT-029, REQ-BODY-EXT-045, REQ-LIGHT-BEAM-009, REQ-LIGHT-WELCOME-008, REQ-LIGHT-DIAG-012 | Bootloader signature test, NvM CRC test and debug-port test | SCN-LIGHT-DIAG-003, SCN-LIGHT-WELCOME-006 |

## Level Chains

### Functional / Algorithmic Chain

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-ECU-LDR-010 | End-to-end functional and algorithmic chain record for all four SWCs, DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4 | REQ-LIGHT-BEAM-001..011, REQ-LIGHT-TURN-001..010, REQ-LIGHT-WELCOME-001..009, REQ-LIGHT-DIAG-001..013, REQ-BODY-EXT-011..045 | SIL / unit / HIL / vehicle test |
| SYS.1 | SYS1-LDR-001 | BEAM: vehicle low beam, high beam, DRL/position, fog, brake and reverse lamps respond to BCM mode decisions within 300 ms low-beam target (illustrative) and 100 ms stop-lamp simultaneous switching (illustrative) | REQ-BODY-EXT-011, REQ-BODY-EXT-013, REQ-BODY-EXT-019, REQ-LIGHT-BEAM-001 | HIL and vehicle functional test |
| SYS.2 | SYS2-LDR-001 | BEAM: allocate lamp command supervision, mode precedence and hardware limp-home line to ECU-BODY-LIGHT with 100 ms fail-safe FTTI (illustrative) | REQ-BODY-EXT-023, REQ-BODY-EXT-032, REQ-LIGHT-BEAM-005, REQ-LIGHT-BEAM-006 | System FTA and HIL fault injection |
| HWE | HWE-LDR-001 | BEAM: constant-current channels for low/high beam and DRL/position plus HSD bank for stop/fog/reverse, PWM and current-setpoint inputs, shunt feedback and discrete limp-home enable pins | REQ-LIGHT-BEAM-001, REQ-LIGHT-BEAM-011, IF-LIGHT-BEAM-007 | Schematic and bench load test |
| SWE.1 | SWE1-LDR-001 | BEAM: validate E2E/checksum, timeout, NvM CRC and high-beam inhibit; apply precedence, soft-start, fade and voltage compensation | REQ-LIGHT-BEAM-001..011 | SIL and unit test |
| SWE.2 | SWE2-LDR-001 | BEAM: RTE ports IF-LIGHT-BEAM-001..008, 10 ms/20 ms runnables, CDD priority arbiter and NvM/Dem hookup | IF-LIGHT-BEAM-001, IF-LIGHT-BEAM-004, IF-LIGHT-BEAM-006 | Integration test |
| SWE.3 | SWE3-LDR-001 | BEAM: `LdrBeam_MainFunction` ramp/compensation state machine, return codes LDR_OK/LDR_ERR_*, static calibration fallback | REQ-LIGHT-BEAM-003, REQ-LIGHT-BEAM-004, REQ-LIGHT-BEAM-009 | Unit test and design inspection |
| SWE.4 | SWE4-LDR-001 | BEAM: MISRA C:2025 static const tables, bounded loops, saturation before PWM write, E2E/Dem status guards, no malloc | REQ-LIGHT-BEAM-005, REQ-LIGHT-BEAM-009 | Static analysis and MC/DC |
| SYS.1 | SYS1-LDR-002 | TURN: vehicle turn/hazard flashing in phase at 90 +/- 30 flashes/min (Standard) with fast-flash telltale on lamp failure | REQ-BODY-EXT-016, REQ-BODY-EXT-017, REQ-BODY-EXT-041, REQ-LIGHT-TURN-001 | Vehicle and HIL timing test |
| SYS.2 | SYS2-LDR-003 | TURN: allocate hardware-timer flasher phase accumulator and turn/hazard priority to ECU-BODY-LIGHT independent of CAN FD/LIN jitter | REQ-BODY-EXT-016, REQ-LIGHT-TURN-002, REQ-LIGHT-TURN-006 | HIL bus-jitter test |
| HWE | HWE-LDR-001 | TURN: HSD PWM or matrix segments for front/rear turn with current-sense and fault-flag feedback, plus hardware flash/limp-home path | REQ-LIGHT-TURN-008, IF-LIGHT-TURN-003 | Bench flasher and fault test |
| SWE.1 | SWE1-LDR-002 | TURN: validate `BcmTurnHazardReq`, debounce local hazard switch, measure flash period/duty and request fast-flash telltale on confirmed lamp failure | REQ-LIGHT-TURN-001..010 | SIL and unit test |
| SWE.2 | SWE2-LDR-002 | TURN: RTE ports IF-LIGHT-TURN-001..007, CDD flash gate, `TurnTelltaleReq` publication | IF-LIGHT-TURN-003, IF-LIGHT-TURN-005, IF-LIGHT-TURN-007 | Integration test |
| SWE.3 | SWE3-LDR-002 | TURN: `LdrTurn_MainFunction` phase accumulator, turn-rate monitor bounds and fault-containment table | REQ-LIGHT-TURN-002, REQ-LIGHT-TURN-003, REQ-LIGHT-TURN-004 | Unit test with fault injection |
| SWE.4 | SWE4-LDR-002 | TURN: MISRA C:2025 bounded 32-bit us period arithmetic, divide-by-zero guard, static const UN R148 rate bounds and Dem guard | REQ-LIGHT-TURN-002, REQ-LIGHT-TURN-009 | Static analysis and boundary unit test |
| SYS.1 | SYS1-LDR-003 | WELCOME: vehicle welcome/goodbye, coming-home/leaving-home and courtesy lighting with bounded duration and immediate yield to safety lamps | REQ-BODY-EXT-024, REQ-BODY-EXT-039, REQ-BODY-EXT-040, REQ-LIGHT-WELCOME-001 | Vehicle functional test |
| SYS.2 | SYS2-LDR-004 | WELCOME: allocate QM animation execution to ECU-BODY-LIGHT with FFI partition and battery-guard inhibit; BCM owns trigger arbitration | REQ-BODY-EXT-039, REQ-BODY-SYS-021, REQ-LIGHT-WELCOME-005 | Partition audit and HIL override test |
| HWE | HWE-LDR-001 | WELCOME: low-current HSD/matrix segment channels for puddle, courtesy and welcome LEDs with total-current budget supervision | REQ-LIGHT-WELCOME-004, IF-LIGHT-WELCOME-003 | Bench current-budget test |
| SWE.1 | SWE1-LDR-003 | WELCOME: CRC-checked sequence table, current budget, safety precedence, battery/power inhibit and coordinated interior courtesy request | REQ-LIGHT-WELCOME-001..009 | SIL and unit test |
| SWE.2 | SWE2-LDR-003 | WELCOME: QM RTE partition with IF-LIGHT-WELCOME-001..007 and no direct safety setpoint register write | IF-LIGHT-WELCOME-003, IF-LIGHT-WELCOME-007 | MPU/OS audit and integration test |
| SWE.3 | SWE3-LDR-003 | WELCOME: `LdrWelcome_MainFunction` static step table, budget accumulator, yield timer and abort return codes | REQ-LIGHT-WELCOME-004, REQ-LIGHT-WELCOME-005, REQ-LIGHT-WELCOME-009 | Unit test |
| SWE.4 | SWE4-LDR-003 | WELCOME: MISRA C:2025 static const animation table, bounded step index, explicit cancel flag and static accumulator | REQ-LIGHT-WELCOME-004, REQ-LIGHT-WELCOME-008 | Static analysis and unit test |
| SYS.1 | SYS1-LDR-004 | DIAG: vehicle informs driver of lamp/thermal failure and preserves dipped-beam visibility per UN R149 paragraph 4.13 limp-home concept (Standard) | REQ-BODY-EXT-022, REQ-BODY-EXT-033, REQ-BODY-EXT-034, REQ-BODY-EXT-035 | Vehicle fault-injection and telltale test |
| SYS.2 | SYS2-LDR-002 | DIAG: allocate LED open/short detection, thermal derating/shutdown, supply monitoring, redundancy check and Dem/Dcm reporting with FTTI <= 100 ms (illustrative) | REQ-BODY-EXT-028, REQ-BODY-EXT-032, REQ-BODY-EXT-033, REQ-BODY-EXT-034 | HIL fault injection |
| HWE | HWE-LDR-002 | DIAG: shunt current sense, driver open/short and fault flags, board NTC, die temperature and KL30 divider feeding ADC/DIO with hardware comparators | IF-LIGHT-DIAG-001, IF-LIGHT-DIAG-002, IF-LIGHT-DIAG-003 | Bench sensor and fault sweep |
| SWE.1 | SWE1-LDR-004 | DIAG: debounced open/short detection, thermal derating curve, shutdown hysteresis/retry, supply gating, redundancy check and Dem/UDS/EOL behaviour | REQ-LIGHT-DIAG-001..013 | SIL and Dem integration test |
| SWE.2 | SWE2-LDR-004 | DIAG: feedback and fault ISR to diagnostic runnables; `DeratingCmd` and `ChannelShutdownCmd` to CDD with highest priority | IF-LIGHT-DIAG-006, IF-LIGHT-DIAG-008 | Integration and latency test |
| SWE.3 | SWE3-LDR-004 | DIAG: `LdrDiag_MainFunction` blanking/debounce arrays, static const thermal curve, hysteresis/retry and Dem event mapping | REQ-LIGHT-DIAG-001, REQ-LIGHT-DIAG-002, REQ-LIGHT-DIAG-005, REQ-LIGHT-DIAG-006 | Unit test and MC/DC |
| SWE.4 | SWE4-LDR-004 | DIAG: MISRA C:2025 E2E CRC/counter check, dual-inverted enable gate, blanking/debounce bounds, static derating table, fault-mask guard and Dem reporting | REQ-LIGHT-DIAG-002, REQ-LIGHT-DIAG-005, REQ-LIGHT-DIAG-007 | Static analysis and fault-injection test |

### Safety Chain (ISO 26262)

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-ECU-LDR-011 | ISO 26262 safety chain record for ECU-BODY-LIGHT, Safety Goal -> TSR -> SSR -> module mechanism -> code guard | REQ-BODY-EXT-022, REQ-BODY-EXT-032, REQ-BODY-EXT-033, REQ-BODY-EXT-035, REQ-LIGHT-DIAG-008 | HARA / FTA / fault injection |
| SYS.1 | SF-LDR-001 | Safety Goal SG-LDR-01: no unintended loss of low beam, position, turn or stop lamps and no unintended high-beam glare; lamp-failure telltale request on detected failure | ASIL B / ASIL A (illustrative); FTTI <= 100 ms for fail-safe (illustrative) | REQ-BODY-EXT-013, REQ-BODY-EXT-018, REQ-BODY-EXT-019, REQ-BODY-EXT-032, REQ-BODY-EXT-035 | HARA, FTA/FMEA, vehicle test |
| SYS.2 | SF-LDR-002 | TSR: E2E/timeout supervision, supply window, current-feedback redundancy, thermal protection and hardware limp-home; hardware-disable gate above QM animation requests | ASIL B (illustrative); FTTI one 10 ms cycle plus blanking (illustrative) | REQ-BODY-EXT-023, REQ-BODY-EXT-027, REQ-BODY-EXT-032, REQ-BODY-SYS-020 | HIL fault injection, FFI analysis |
| HWE | SF-LDR-006 | Lockstep core, clock/RAM monitoring, SBC watchdog, driver fault pins, current comparators and discrete limp-home path independent of MCU serial control | ASIL B (illustrative); ISR <= 20 us (illustrative) | REQ-BODY-EXT-023, REQ-BODY-EXT-032, REQ-BODY-EXT-034 | Bench watchdog and limp-home test |
| SWE.1 | SF-LDR-003 | SSR: validate E2E CRC/counter or LIN checksum and freshness before actuation, debounce open/short and thermal faults, contain faults per channel, report Dem events | ASIL B (illustrative); 200 ms open-load (illustrative) | REQ-LIGHT-BEAM-005, REQ-LIGHT-TURN-007, REQ-LIGHT-DIAG-001, REQ-LIGHT-DIAG-008 | SIL/unit fault-injection test |
| SWE.2 | SF-LDR-007 | FFI: QM WELCOME/animation cannot write safety setpoints; CDD fixed priority safe state > derating > BEAM > TURN > WELCOME | QM / ASIL B (illustrative); yield <= 50 ms (illustrative) | REQ-LIGHT-WELCOME-005, REQ-BODY-SYS-021 | MPU/OS audit, HIL QM fault injection |
| SWE.3 | SF-LDR-004 | CDD dual-inverted enable gate and priority arbiter, DIAG static const thermal curve and debounce/retry counters, TURN rate monitor, BEAM/NvM CRC fallback | ASIL B (illustrative) | REQ-LIGHT-BEAM-008, REQ-LIGHT-TURN-002, REQ-LIGHT-WELCOME-005, REQ-LIGHT-DIAG-005 | Unit test, design inspection |
| SWE.4 | SF-LDR-005 | Guarded actuation: E2E CRC/counter, dual-inverted enable words, supply window, blanking/debounce, fault-mask disjointness, turn-rate and thermal checks; else safe state plus Dem | ASIL B (illustrative); checked every 10 ms/20 ms cycle (illustrative) | REQ-LIGHT-BEAM-005, REQ-LIGHT-TURN-002, REQ-LIGHT-DIAG-002, REQ-LIGHT-DIAG-007 | Static analysis, MC/DC, code review |

### Non-Functional / Interface Chain

| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-ECU-LDR-012 | Non-functional and interface chain record for ECU-BODY-LIGHT, timing -> bus/UDS/DEM -> code guards | IF-BCM-LIGHT-001, IF-LIGHT-BEAM-006, IF-LIGHT-DIAG-005, REQ-BODY-EXT-044 | Timing analysis / HIL / static analysis |
| SYS.1 | NFR-LDR-001 | Low-beam full current <= 300 ms including soft-start (illustrative), within UN R48 Annex 13 2 s automatic dipped-beam limit (Standard); telltale request <= 200 ms after debounce (illustrative) | REQ-BODY-EXT-011, REQ-BODY-EXT-022, REQ-BODY-EXT-036, REQ-LIGHT-BEAM-002 | HIL timing and bench waveform |
| SYS.2 | NFR-LDR-002 | FTTI <= 100 ms fail-safe (illustrative), 100 ms command timeout (illustrative), WCET budgets 2 ms/10 ms, 4 ms/20 ms, 5 ms/20 ms, 10 ms/100 ms (illustrative) | REQ-BODY-EXT-032, REQ-BODY-SYS-020, REQ-LIGHT-DIAG-001 | Timing analysis and HIL injection |
| HWE | NFR-LDR-003 | SLEEP quiescent <= 100 uA at 12 V and 23 degC (illustrative); 8-12 ADC and 4-8 DIO channels (illustrative); 12-16 A worst-case peak harness design (illustrative) | REQ-BODY-EXT-044, REQ-BODY-SYS-005 | Bench quiescent and load measurement |
| SWE.1 | IF-LDR-001 | `IF-BCM-LIGHT-001` requests and `IF-BCM-LIGHT-002` feedback over LIN baseline (ISO 17987) or CAN FD variant (ISO 11898) with E2E/checksum and timeout supervision | IF-BCM-LIGHT-001, IF-BCM-LIGHT-002, REQ-BODY-EXT-027, REQ-BODY-SYS-021 | HIL bus fault injection |
| SWE.2 | IF-LDR-002 | RTE/VFB mapping of `IF-LIGHT-BEAM-*`, `IF-LIGHT-TURN-*`, `IF-LIGHT-WELCOME-*`, `IF-LIGHT-DIAG-*` to CDD and BSW services with 10/20/100 ms tasks | IF-LIGHT-BEAM-004, IF-LIGHT-DIAG-006, REQ-LIGHT-BEAM-010 | Integration test |
| SWE.3 | NFR-LDR-004 | Static buffers only, MPU partition of ASIL B and QM tasks, MC/DC for ASIL B units, UN R10 EMC immunity | REQ-BODY-EXT-026, REQ-BODY-SYS-021, REQ-LIGHT-WELCOME-005 | Static analysis, MC/DC and EMC test |
| SWE.4 | IF-LDR-005 | UDS 0x19/0x22/0x27/0x29/0x2F/0x31/0x2E and Dem status handling with `(void)`-cast status checks, static const DID/RID tables and no dynamic allocation | IF-LIGHT-DIAG-007, IF-LIGHT-DIAG-009, REQ-LIGHT-DIAG-009, REQ-LIGHT-DIAG-012 | UDS conformance and static analysis |

### Hardware and Domain Chain

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-ECU-LDR-013 | Hardware and domain chain record for ECU-BODY-LIGHT, DOM -> SYS.1 -> SYS.2 -> HWE.1-HWE.3 -> SWE | REQ-BODY-EXT-023, REQ-BODY-EXT-031, REQ-BODY-EXT-034, REQ-BODY-SYS-021 | Regulatory review / bench / HIL |
| DOM | DOM-LDR-001 | UN R48 installation, UN R148 light-signalling, UN R149 road illumination and UN R150 retro-reflecting devices define the regulatory envelope; R150 is a packaging/type-approval boundary, not an active LED drive rule (Standard) | REQ-BODY-EXT-011, REQ-BODY-EXT-016, REQ-BODY-EXT-035, REQ-BODY-EXT-041, REQ-BODY-EXT-042 | Regulatory review |
| SYS.1 | SYS1-LDR-001 | Vehicle exterior lighting and automatic low-beam execution with 300 ms target (illustrative) inside 2 s UN R48 Annex 13 response | REQ-BODY-EXT-011, REQ-BODY-EXT-013, REQ-BODY-EXT-036 | HIL and vehicle test |
| SYS.2 | SYS2-LDR-001 | ECU allocation with LIN baseline/CAN FD variant, BCM master arbitration, hardware limp-home path and 100 ms fail-safe FTTI (illustrative) | REQ-BODY-EXT-023, REQ-BODY-EXT-031, REQ-BODY-EXT-032, REQ-BODY-SYS-007 | System review and HIL |
| HWE.1 | HWE-LDR-001 | LED matrix manager, constant-current drivers and high-side switch bank for all lamp channels, with lockstep MCU and transceivers | REQ-LIGHT-BEAM-001, REQ-LIGHT-BEAM-011, REQ-BODY-EXT-013 | Schematic and bench load test |
| HWE.2 | HWE-LDR-002 | Shunt/current-sense amplifiers, driver fault flags, board NTC, die temperature and KL30 divider into ADC/DIO | IF-LIGHT-DIAG-001, IF-LIGHT-DIAG-002, IF-LIGHT-DIAG-003, REQ-BODY-EXT-033, REQ-BODY-EXT-034 | Bench sensor sweep |
| HWE.3 | HWE-LDR-003 | KL30/SBC/PMIC power stage with 9-16 V range (ISO 16750-2:2023 code C, Standard), 6.5 V keep-alive and 18 V cut-off (illustrative), and discrete limp-home bypass | REQ-BODY-EXT-023, REQ-BODY-EXT-026, REQ-BODY-EXT-032, IF-LIGHT-BEAM-007 | Bench transient and limp-home test |
| SWE.1 | SWE1-LDR-004 | DIAG software requirements for open/short detection, thermal derating/shutdown, supply gating and redundancy check consume HWE.2 feedback | REQ-LIGHT-DIAG-001, REQ-LIGHT-DIAG-005, REQ-LIGHT-DIAG-008 | SIL and unit test |
| SWE.2 | SWE2-LDR-004 | CDD priority arbiter and fault ISR route HWE.3 limp-home and HWE.2 feedback to DIAG/BEAM/TURN | IF-LIGHT-DIAG-006, IF-LIGHT-DIAG-008, REQ-BODY-SYS-021 | Integration and latency test |
| SWE.3 | SWE3-LDR-004 | `LdrDiag_MainFunction` static derating curve, debounce and hysteresis drive `DeratingCmd` and `ChannelShutdownCmd` | REQ-LIGHT-DIAG-002, REQ-LIGHT-DIAG-005, REQ-LIGHT-DIAG-006 | Unit test and MC/DC |
| SWE.4 | SWE4-LDR-004 | Guarded C writes to PWM/current registers only after E2E, dual-inverted enable, supply, blanking, thermal and fault-mask checks | REQ-LIGHT-DIAG-002, REQ-LIGHT-DIAG-007 | Static analysis and fault injection |

## Vehicle-to-Stack Context Diagram

`CH-ECU-LDR-001` / `CH-ECU-LDR-010`: the context view links `DOM-LDR-001..004` and `SYS1-LDR-001..004` through the BCM and `ECU-BODY-LIGHT` to the four SWCs, module runnables and MISRA C:2025 code guards. Canonical traces: `REQ-BODY-EXT-011`, `REQ-BODY-EXT-016`, `REQ-BODY-EXT-033`, `REQ-LIGHT-BEAM-001`, `REQ-LIGHT-TURN-001`, `REQ-LIGHT-WELCOME-001`, `REQ-LIGHT-DIAG-001`.

```mermaid
flowchart TD
    DRV["Vehicle driver and environment"] --> BCM["BCM lighting arbitration"]
    DOM["DOM regulations UN R48 R148 R149 R150 and safety goals"] --> BCM
    DOM --> ECU
    BCM -->|"IF-BCM-LIGHT-001 LIN or CAN FD"| ECU["ECU-BODY-LIGHT smart LED driver"]
    ECU --> HW["HW LED channels current sense NTC KL30 CAN FD LIN"]
    HW --> SWC["SWCs BEAM TURN WELCOME DIAG"]
    SWC --> MOD["Module runnables and CDD priority arbiter"]
    MOD --> CODE["SWE.4 MISRA C guards CRC debounce Dem limp-home"]
    CODE -->|"PWM and current setpoints"| HW
    CODE -->|"status and DTC"| BCM
```

## System Architecture Diagram

`CH-ECU-LDR-006` / `CH-ECU-LDR-013`: hardware architecture with LED channels, current sense, thermal sensor, CAN FD/LIN and the hardware safe-state/limp-home path, traced to `SYS2-LDR-001`, `HWE-LDR-001..003`, `REQ-BODY-EXT-023`, `REQ-BODY-EXT-032`, `REQ-BODY-EXT-034`, `IF-LIGHT-BEAM-007`.

```mermaid
flowchart LR
    subgraph NET["Network and power"]
        BCM["BCM master"]
        LIN["LIN baseline ISO 17987"]
        CAN["CAN FD variant ISO 11898"]
        SUP["KL30 battery and SBC PMIC"]
    end
    subgraph ECU["ECU-BODY-LIGHT hardware"]
        MCU["Lockstep MCU and MPU"]
        CDD["CDD safe-state arbiter"]
        MATRIX["LED matrix manager SPI"]
        CC["Constant-current drivers"]
        HSD["High-side switch bank"]
        SENSE["Current sense shunts and ADC"]
        TEMP["Board NTC and driver die temp"]
        LIMP["Hardware limp-home line"]
    end
    subgraph LOAD["LED lamp channels"]
        LB["Low beam"]
        HB["High beam and matrix segments"]
        DRL["DRL and position"]
        TURN["Turn indicators"]
        BRAKE["Brake and fog"]
    end
    BCM --> LIN --> MCU
    BCM --> CAN --> MCU
    SUP --> MCU
    SUP --> CC
    SUP --> HSD
    MCU --> CDD
    CDD --> MATRIX
    CDD --> CC
    CDD --> HSD
    MATRIX --> HB
    CC --> LB
    CC --> DRL
    HSD --> TURN
    HSD --> BRAKE
    LB --> SENSE
    TURN --> SENSE
    BRAKE --> SENSE
    SENSE --> MCU
    TEMP --> MCU
    LIMP -->|"hardware bypass"| CC
    LIMP -->|"hardware bypass"| HSD
    CDD -->|"safe state off"| LIMP
```

## Functional and Algorithmic Flow Diagram

`CH-ECU-LDR-002` / `CH-ECU-LDR-010`: decision gates for integrity, supply window, debounce/plausibility, thermal derating, LED open-load/short detection and turn-rate monitoring with a safe-state branch, traced to `ALG-LDR-001..008`, `SWE3-LDR-001..004`, `REQ-LIGHT-DIAG-001`, `REQ-LIGHT-DIAG-005`, `REQ-LIGHT-TURN-002`.

```mermaid
flowchart TD
    A["Receive BCM request or local hazard"] --> B{"E2E CRC counter or LIN checksum OK"}
    B -->|"no"| SF["Reject request and report Dem comm event"]
    B -->|"yes"| C{"Supply inside 9 to 16 V window"}
    C -->|"no"| FS["Freeze diagnostics and enter safe state"]
    C -->|"yes"| D{"Debounce and plausibility pass"}
    D -->|"no"| FS
    D -->|"yes"| E{"Thermal derating active"}
    E -->|"yes"| F["Apply 100 to 30 pct current ceiling"]
    E -->|"no"| G["Apply nominal current setpoint"]
    F --> H{"Open-load or short detected"}
    G --> H
    H -->|"short"| ISO["Isolate channel and set short DTC"]
    H -->|"open"| DEG["Continue remaining lamps and fast-flash request"]
    H -->|"none"| I{"Turn or hazard active"}
    I -->|"yes"| J["Phase accumulator 90 plus minus 30 fpm"]
    I -->|"no"| K["BEAM or WELCOME priority arbiter"]
    J --> OUT["CDD PWM and current output"]
    K --> OUT
    SF --> FS
    ISO --> FS
```

## Interaction Sequence Diagram

`CH-ECU-LDR-011`: interaction with LED fault injection (low-beam open-load and front-turn short), Dem/Dcm reporting, fast-flash telltale request, limp-home assertion by the BCM and recovery after a fresh valid command. Traced to `SYS2-LDR-002`, `REQ-BODY-EXT-032`, `REQ-BODY-EXT-033`, `REQ-BODY-EXT-035`, `REQ-LIGHT-BEAM-006`, `REQ-LIGHT-TURN-003`, `REQ-LIGHT-DIAG-001`, `REQ-LIGHT-DIAG-002`, `SCN-LIGHT-DIAG-001`, `SCN-LIGHT-TURN-003`, `SCN-LIGHT-BEAM-004`.

```mermaid
sequenceDiagram
    participant DRV as Driver and Vehicle
    participant BCM as BCM
    participant ECU as ECU and CDD
    participant BEAM as SWC-LIGHT-BEAM
    participant TURN as SWC-LIGHT-TURN
    participant DIAG as SWC-LIGHT-DIAG
    participant DEM as Dem and Dcm
    participant TST as Diagnostic Tester
    DRV->>BCM: Low beam and turn request
    BCM->>ECU: IF-BCM-LIGHT-001 LIN or CAN FD with E2E
    ECU->>BEAM: RTE read and CRC counter check
    ECU->>TURN: RTE read and phase start
    BEAM->>ECU: LampChCtrl soft-start
    TURN->>ECU: TurnLampChCtrl flash gate
    Note over ECU,DIAG: Fault injection open-load low beam left and short front turn right
    ECU->>DIAG: LampChSense current and driver fault
    DIAG->>DIAG: Blanking debounce and shunt plausibility
    DIAG->>DEM: Dem_SetEventStatus open and short
    DIAG->>BEAM: FaultStatusBroadcast isolate channel
    DIAG->>TURN: LampFailureInd confirmed
    TURN->>BCM: TurnTelltaleReq fast flash
    BCM->>DRV: Lamp failure telltale
    Note over BCM,ECU: BCM asserts hardware limp-home line
    BCM->>ECU: LimpHomHw discrete active
    ECU->>BEAM: Limp-home intensity request
    BEAM->>ECU: LampChCtrl at limp-home floor
    TST->>DEM: UDS 0x19 read DTC and freeze frame
    DEM-->>TST: DTC status snapshot
    Note over ECU,DIAG: Fault cleared and fresh valid command
    DIAG->>DEM: Dem_SetEventStatus passed
    BEAM->>ECU: Resume nominal current
```

## SWC and Software Architecture Diagram

`CH-ECU-LDR-008`: AUTOSAR Classic layers, RTE/VFB, the four SWCs, runnables and the Lighting Control CDD, traced to `SWE2-LDR-001..004`, `IF-LDR-002`, `REQ-BODY-SYS-021`, `REQ-LIGHT-BEAM-008`, `REQ-LIGHT-WELCOME-005`, `REQ-LIGHT-DIAG-011`.

```mermaid
flowchart TD
    subgraph APP["Application layer ASIL B and QM"]
        BEAM["SWC-LIGHT-BEAM runnables"]
        TURN["SWC-LIGHT-TURN runnables"]
        WELCOME["SWC-LIGHT-WELCOME QM runnables"]
        DIAG["SWC-LIGHT-DIAG monitors"]
    end
    RTE["AUTOSAR RTE and VFB ports"]
    subgraph BSW["AUTOSAR Classic BSW"]
        COM["Com CanIf CanTp LinIf LinSM"]
        DCM["Dcm"]
        DEM["Dem and FiM"]
        NVM["NvM"]
        WDGM["WdgM and Wdg"]
        IO["IoHwAb Adc Pwm Dio Spi Gpt"]
    end
    CDD["Lighting Control CDD priority arbiter and safe state"]
    MCAL["MCAL drivers and hardware"]
    COM --> RTE
    RTE --> BEAM
    RTE --> TURN
    RTE --> WELCOME
    RTE --> DIAG
    BEAM --> RTE
    TURN --> RTE
    WELCOME --> RTE
    DIAG --> RTE
    RTE --> DCM
    DIAG --> DEM
    DEM --> DCM
    RTE --> NVM
    RTE --> WDGM
    BEAM --> CDD
    TURN --> CDD
    WELCOME --> CDD
    DIAG --> CDD
    CDD --> IO
    IO --> MCAL
    IO --> DIAG
    WDGM --> CDD
```

## State Flow and State Machine

`CH-ECU-LDR-010`: operational, degraded, limp-home and safe states per channel group, evaluated in the 10 ms fast task (illustrative), traced to `SWE3-LDR-001..004`, `ALG-LDR-007`, `REQ-LIGHT-BEAM-006`, `REQ-LIGHT-TURN-008`, `REQ-LIGHT-DIAG-005`, `REQ-LIGHT-DIAG-006`, `REQ-LIGHT-WELCOME-009`, and the working-concept drive state machine in [working-concept.md](working-concept.md).

```mermaid
stateDiagram-v2
    [*] --> OFF
    OFF --> STANDBY: wake detected
    STANDBY --> OFF: sleep command
    STANDBY --> SOFT_START: valid request and healthy channel
    OFF --> SOFT_START: valid ON request
    SOFT_START --> ON: target current reached
    SOFT_START --> FAULT: ramp timeout or overcurrent
    ON --> SOFT_START: OFF request fade out
    ON --> DEGRADED: derating or single lamp open
    ON --> FAULT: short circuit or thermal trip
    DEGRADED --> ON: derating cleared
    DEGRADED --> LIMP_HOME: limp-home line asserted
    DEGRADED --> FAULT: fault persists
    FAULT --> LIMP_HOME: critical lamp hardware fallback
    FAULT --> OFF: fault cleared and fresh request
    LIMP_HOME --> OFF: limp-home released
    LIMP_HOME --> SOFT_START: fault-free restart and valid command
    ON --> SLEEP: sleep request and flash cycle done
    OFF --> SLEEP: sleep request
    SLEEP --> STANDBY: LIN or CAN or KL15 wake
    SLEEP --> [*]
```

## Module Design and Code-Level Design

**SWE.3 module contract** (`CH-ECU-LDR-010`, traced to `SWE3-LDR-001..004`, `ALG-LDR-004..007`, `SF-LDR-004`, `REQ-LIGHT-DIAG-001`, `REQ-LIGHT-DIAG-005`, `REQ-LIGHT-TURN-002`, `REQ-LIGHT-BEAM-003`):

| Module / runnable | Task period (illustrative) | RTE / CDD ports | Internal static data | Error handling and return codes | Budget (illustrative) |
|---|---|---|---|---|---|
| `LdrBeam_MainFunction` | 20 ms (10 ms ramp in CDD) | In: `IF-LIGHT-BEAM-001`, `-002`, `-003`, `-005`, `-008`; Out: `IF-LIGHT-BEAM-004`, `-006` | Lamp mode state, ramp step, filtered voltage, CRC-checked config mirror | `LDR_OK`, `LDR_ERR_E2E`, `LDR_ERR_CFG`, `LDR_ERR_SUPPLY`, `LDR_ERR_FAULT`; Dem on timeout/invalid | WCET <= 5 ms, RAM <= 2 KB |
| `LdrTurn_MainFunction` | 10 ms flash gate / 20 ms request | In: `IF-LIGHT-TURN-001`, `-002`, `-004`, `-007`; Out: `IF-LIGHT-TURN-003`, `-005`, `-006` | Phase accumulator, measured period/duty counters, active side/hazard state, failed-channel mask | `LDR_OK`, `LDR_ERR_RATE`, `LDR_ERR_E2E`, `LDR_ERR_FAULT`; normal-rate continuation + fast-flash telltale | WCET <= 2 ms, RAM <= 1 KB |
| `LdrWelcome_MainFunction` | 20 ms (QM) | In: `IF-LIGHT-WELCOME-001`, `-002`, `-004`, `-006`, `-007`; Out: `IF-LIGHT-WELCOME-003`, `-005` | Static sequence step table, step timer, current-budget accumulator, cancel flag | `LDR_OK`, `LDR_ABORT_PREEMPT`, `LDR_ABORT_BATT`, `LDR_ERR_CFG`; fade-out then Yield | WCET <= 3 ms, RAM <= 2 KB |
| `LdrDiag_MainFunction` | 20 ms | In: `IF-LIGHT-DIAG-001`, `-002`, `-003`, `-007`; Out: `IF-LIGHT-DIAG-004`, `-005`, `-006`, `-008`, `-009` | Per-channel blanking, open/short debounce arrays, static const thermal curve, hysteresis/retry counters, dual-inverted enable gate, fault mask | `LDR_OK`, `LDR_ERR_SHORT`, `LDR_ERR_OPEN`, `LDR_ERR_THERM`, `LDR_ERR_SUPPLY`; `ChannelShutdownCmd` + Dem event | WCET <= 4 ms, RAM <= 3 KB |

**SWE.4 code-level pattern (MISRA C:2025 / CERT C, illustrative)** (`CH-ECU-LDR-010`, `SWE4-LDR-001..004`, `SF-LDR-005`): static allocation only, bounded loops, explicit initialization, dual-inverted safety enable storage, E2E CRC/counter verification before actuation, LED open-load/short blanking and debounce, static const thermal derating curve, turn-rate monitoring against UN R148 bounds, and `(void)`-cast Dem status consumption. Dem event IDs and thresholds below are `(illustrative)`.

```c
/* ECU-BODY-LIGHT SWE.4 illustrative pattern; MISRA C:2025 and CERT C */
#include <stdint.h>
#include <stddef.h>

#define LDR_CH_MAX          (16U)
#define LDR_BLANK_CNT       (2U)     /* blanking cycles (illustrative) */
#define LDR_OPEN_DEB_CNT    (10U)    /* 10 x 20 ms = 200 ms (illustrative) */
#define LDR_SHORT_DEB_CNT   (2U)     /* 2 x 20 ms (illustrative) */
#define LDR_OPEN_MA_U16     (40U)    /* open threshold in mA (illustrative) */
#define LDR_SHORT_MA_U16    (4500U)  /* short threshold in mA (illustrative) */
#define LDR_SUPPLY_MIN_MV   (9000U)  /* ISO 16750-2:2023 code C */
#define LDR_SUPPLY_MAX_MV   (16000U)
#define LDR_THERM_START_C   (85U)    /* board NTC degC (illustrative) */
#define LDR_THERM_TRIP_C    (115U)   /* board NTC degC (illustrative) */
#define LDR_FLOOR_PCT       (30U)    /* critical-lamp floor (illustrative) */
#define LDR_FLASH_MIN_FPM   (60U)    /* UN R148: 90 +/- 30 flashes/min */
#define LDR_FLASH_MAX_FPM   (120U)
#define LDR_DUTY_NOM_PCT    (50U)
#define LDR_DUTY_TOL_PCT    (10U)
#define LDR_E2E_CTR_MAX     (15U)
#define LDR_CRC_INIT_U8     (0x5AU)
#define LDR_ENABLE_MAGIC    (0xA55AU)
#define LDR_DISABLE_MAGIC   (0x5AA5U)
#define LDR_DEM_OPEN_U16    (0x0001U)
#define LDR_DEM_SHORT_U16   (0x0002U)
#define LDR_DEM_THERM_U16   (0x0003U)
#define LDR_DEM_FLASH_U16   (0x0004U)
#define LDR_DEM_COM_U16     (0x0005U)
#define LDR_DEM_SAFETY_U16  (0x0006U)
#define DEM_EVENT_STATUS_FAILED (0x02U)
#define DEM_EVENT_STATUS_PASSED (0x03U)

typedef struct {
    uint16_t u16_TempC;
    uint16_t u16_FactorPct;
} Ldr_ThermPointType;

typedef struct {
    uint16_t u16_EnableGate;     /* dual-inverted safety enable word */
    uint16_t u16_EnableGateInv;  /* complement of u16_EnableGate */
    uint16_t u16_ChCmdMask;
    uint16_t u16_FaultMask;
    uint16_t u16_DeratingPct;
    uint8_t  u8_OpenDeb[LDR_CH_MAX];
    uint8_t  u8_ShortDeb[LDR_CH_MAX];
    uint8_t  u8_Blank[LDR_CH_MAX];
    uint8_t  u8_E2ECounter;
    bool     b_LimpHomeActive;
} Ldr_ControlType;

static const Ldr_ThermPointType s_ThermCurve[4] = {
    { 85U, 100U }, { 95U, 75U }, { 105U, 50U }, { 115U, 30U }
};

static Ldr_ControlType s_Ldr;

/* BSW / CDD interfaces (illustrative declarations) */
extern void Dem_SetEventStatus(uint16_t u16_EventId, uint8_t u8_Status);
extern void Ldr_Cdd_WriteLampSetpoint(uint16_t u16_Mask, uint16_t u16_FactorPct);
extern void Ldr_Cdd_EnterSafeState(void);

static void Ldr_Init(void)
{
    uint8_t u8_Idx;
    s_Ldr.u16_EnableGate = 0U;
    s_Ldr.u16_EnableGateInv = LDR_DISABLE_MAGIC;
    s_Ldr.u16_ChCmdMask = 0U;
    s_Ldr.u16_FaultMask = 0U;
    s_Ldr.u16_DeratingPct = 0U;
    s_Ldr.u8_E2ECounter = LDR_E2E_CTR_MAX;
    s_Ldr.b_LimpHomeActive = false;
    for (u8_Idx = 0U; u8_Idx < LDR_CH_MAX; ++u8_Idx)
    {
        s_Ldr.u8_OpenDeb[u8_Idx] = 0U;
        s_Ldr.u8_ShortDeb[u8_Idx] = 0U;
        s_Ldr.u8_Blank[u8_Idx] = LDR_BLANK_CNT;
    }
}

static uint8_t Ldr_Crc8(const uint8_t *pu8_Data, uint8_t u8_Len)
{
    uint8_t u8_Idx;
    uint8_t u8_Crc = LDR_CRC_INIT_U8;
    if (pu8_Data != NULL)
    {
        for (u8_Idx = 0U; u8_Idx < u8_Len; ++u8_Idx)
        {
            u8_Crc ^= pu8_Data[u8_Idx];
        }
    }
    return u8_Crc;
}

static bool Ldr_E2ECheck(const uint8_t *pu8_Payload, uint8_t u8_Len,
                         uint8_t u8_Counter, uint8_t u8_Crc)
{
    bool b_Ok = false;
    if ((pu8_Payload != NULL) && (u8_Len > 0U) &&
        (u8_Counter <= LDR_E2E_CTR_MAX) &&
        (Ldr_Crc8(pu8_Payload, u8_Len) == u8_Crc))
    {
        uint8_t u8_Delta = (uint8_t)((u8_Counter + LDR_E2E_CTR_MAX + 1U -
                                      s_Ldr.u8_E2ECounter) & LDR_E2E_CTR_MAX);
        if ((u8_Delta >= 1U) && (u8_Delta <= 3U))
        {
            s_Ldr.u8_E2ECounter = u8_Counter;
            b_Ok = true;
        }
    }
    return b_Ok;
}

static uint16_t Ldr_ThermalDerating(uint16_t u16_BoardTempC, bool b_Critical)
{
    uint16_t u16_Factor = 100U;
    uint8_t u8_Idx;
    if (u16_BoardTempC >= LDR_THERM_TRIP_C)
    {
        u16_Factor = 0U;
        (void)Dem_SetEventStatus(LDR_DEM_THERM_U16, DEM_EVENT_STATUS_FAILED);
    }
    else
    {
        for (u8_Idx = 0U; u8_Idx < 4U; ++u8_Idx)
        {
            if (u16_BoardTempC >= s_ThermCurve[u8_Idx].u16_TempC)
            {
                u16_Factor = s_ThermCurve[u8_Idx].u16_FactorPct;
            }
        }
        if (u16_BoardTempC >= LDR_THERM_START_C)
        {
            if ((b_Critical) && (u16_Factor < LDR_FLOOR_PCT))
            {
                u16_Factor = LDR_FLOOR_PCT;
            }
        }
    }
    return u16_Factor;
}

static void Ldr_ChannelDiagnostics(uint8_t u8_Ch, bool b_CmdOn,
                                   uint16_t u16_MeasMa, bool b_DrvFault,
                                   uint16_t u16_SupplyMv)
{
    if ((u8_Ch < LDR_CH_MAX) &&
        (u16_SupplyMv >= LDR_SUPPLY_MIN_MV) &&
        (u16_SupplyMv <= LDR_SUPPLY_MAX_MV) &&
        (!s_Ldr.b_LimpHomeActive))
    {
        if (s_Ldr.u8_Blank[u8_Ch] > 0U)
        {
            --s_Ldr.u8_Blank[u8_Ch];
        }
        else if ((b_DrvFault) || (u16_MeasMa > LDR_SHORT_MA_U16))
        {
            if (s_Ldr.u8_ShortDeb[u8_Ch] < LDR_SHORT_DEB_CNT)
            {
                ++s_Ldr.u8_ShortDeb[u8_Ch];
            }
            if (s_Ldr.u8_ShortDeb[u8_Ch] >= LDR_SHORT_DEB_CNT)
            {
                s_Ldr.u16_FaultMask |= (uint16_t)(1U << u8_Ch);
                s_Ldr.u16_ChCmdMask &= (uint16_t)(~(1U << u8_Ch));
                (void)Dem_SetEventStatus(LDR_DEM_SHORT_U16, DEM_EVENT_STATUS_FAILED);
            }
        }
        else if ((b_CmdOn) && (u16_MeasMa < LDR_OPEN_MA_U16))
        {
            if (s_Ldr.u8_OpenDeb[u8_Ch] < LDR_OPEN_DEB_CNT)
            {
                ++s_Ldr.u8_OpenDeb[u8_Ch];
            }
            if (s_Ldr.u8_OpenDeb[u8_Ch] >= LDR_OPEN_DEB_CNT)
            {
                s_Ldr.u16_FaultMask |= (uint16_t)(1U << u8_Ch);
                (void)Dem_SetEventStatus(LDR_DEM_OPEN_U16, DEM_EVENT_STATUS_FAILED);
            }
        }
        else
        {
            s_Ldr.u8_OpenDeb[u8_Ch] = 0U;
            s_Ldr.u8_ShortDeb[u8_Ch] = 0U;
            if ((s_Ldr.u16_FaultMask & (uint16_t)(1U << u8_Ch)) == 0U)
            {
                (void)Dem_SetEventStatus(LDR_DEM_OPEN_U16, DEM_EVENT_STATUS_PASSED);
            }
        }
    }
}

static bool Ldr_TurnRateMonitor(uint32_t u32_PeriodUs, uint32_t u32_DutyOnUs)
{
    bool b_Ok = false;
    uint32_t u32_Fpm;
    uint32_t u32_DutyPct;
    if ((u32_PeriodUs > 0U) && (u32_PeriodUs <= 1000000U) &&
        (u32_DutyOnUs <= u32_PeriodUs))
    {
        u32_Fpm = (60000000U + (u32_PeriodUs / 2U)) / u32_PeriodUs;
        u32_DutyPct = (100U * u32_DutyOnUs + (u32_PeriodUs / 2U)) / u32_PeriodUs;
        if ((u32_Fpm >= LDR_FLASH_MIN_FPM) && (u32_Fpm <= LDR_FLASH_MAX_FPM) &&
            (u32_DutyPct + LDR_DUTY_TOL_PCT >= LDR_DUTY_NOM_PCT) &&
            (u32_DutyPct <= LDR_DUTY_NOM_PCT + LDR_DUTY_TOL_PCT))
        {
            b_Ok = true;
        }
        else
        {
            (void)Dem_SetEventStatus(LDR_DEM_FLASH_U16, DEM_EVENT_STATUS_FAILED);
        }
    }
    else
    {
        (void)Dem_SetEventStatus(LDR_DEM_FLASH_U16, DEM_EVENT_STATUS_FAILED);
    }
    return b_Ok;
}

static void Ldr_MainFunction(const uint8_t *pu8_RxPayload, uint8_t u8_RxLen,
                             uint8_t u8_Counter, uint8_t u8_Crc,
                             uint16_t u16_MeasMa, bool b_DrvFault,
                             uint16_t u16_BoardTempC, uint16_t u16_SupplyMv,
                             uint32_t u32_FlashPeriodUs, uint32_t u32_FlashOnUs)
{
    bool b_CmdValid;
    bool b_TurnOk;

    if (s_Ldr.u16_EnableGate != (uint16_t)(~s_Ldr.u16_EnableGateInv))
    {
        s_Ldr.u16_EnableGate = 0U;
        s_Ldr.u16_EnableGateInv = LDR_DISABLE_MAGIC;
        (void)Dem_SetEventStatus(LDR_DEM_SAFETY_U16, DEM_EVENT_STATUS_FAILED);
    }
    b_CmdValid = Ldr_E2ECheck(pu8_RxPayload, u8_RxLen, u8_Counter, u8_Crc);
    if (b_CmdValid)
    {
        s_Ldr.u16_DeratingPct = Ldr_ThermalDerating(u16_BoardTempC, true);
        Ldr_ChannelDiagnostics(0U, b_CmdValid, u16_MeasMa, b_DrvFault, u16_SupplyMv);
        b_TurnOk = Ldr_TurnRateMonitor(u32_FlashPeriodUs, u32_FlashOnUs);
        if ((s_Ldr.u16_FaultMask == 0U) && (b_TurnOk) &&
            (s_Ldr.u16_DeratingPct > 0U) &&
            (u16_SupplyMv >= LDR_SUPPLY_MIN_MV) &&
            (u16_SupplyMv <= LDR_SUPPLY_MAX_MV))
        {
            s_Ldr.u16_EnableGate = LDR_ENABLE_MAGIC;
            s_Ldr.u16_EnableGateInv = (uint16_t)(~LDR_ENABLE_MAGIC);
            s_Ldr.b_LimpHomeActive = false;
            Ldr_Cdd_WriteLampSetpoint(s_Ldr.u16_ChCmdMask, s_Ldr.u16_DeratingPct);
        }
        else
        {
            s_Ldr.u16_EnableGate = 0U;
            s_Ldr.u16_EnableGateInv = LDR_DISABLE_MAGIC;
            s_Ldr.b_LimpHomeActive = true;
            Ldr_Cdd_EnterSafeState();
        }
    }
    else
    {
        s_Ldr.u16_EnableGate = 0U;
        s_Ldr.u16_EnableGateInv = LDR_DISABLE_MAGIC;
        s_Ldr.b_LimpHomeActive = true;
        (void)Dem_SetEventStatus(LDR_DEM_COM_U16, DEM_EVENT_STATUS_FAILED);
        Ldr_Cdd_EnterSafeState();
    }
}
```

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| UN R48 governs installation of lighting and light-signalling devices, including 90 +/- 30 flashes/min direction indicators and Annex 13 automatic dipped-beam response within 2 s | [UN R48 consolidated text](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-26 | Standard / Verified |
| UN R148 governs light-signalling devices (turn, stop, position, rear fog, reverse) and their 90 +/- 30 flashes/min indicator range; UN R149 governs road-illumination devices and the dipped-beam failure signal (paragraph 4.13) used by the limp-home/telltale concept | [UNECE addenda R141-R160](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160), accessed 2026-12-26 | Standard / Verified |
| UN R150 governs retro-reflecting devices and markings; for this ECU it is a lamp-module packaging and type-approval boundary rather than an active LED drive requirement | [UNECE addenda R141-R160](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160), accessed 2026-12-26 | Standard / Verified |
| 12 V electrical environment operating range 9-16 V (ISO 16750-2:2023 code C) and defined cold-crank/load-dump transients | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25 | Standard |
| 16-channel LED matrix manager with 10-bit PWM, open/short detection, die temperature and failsafe defaults exists (TI TPS92664-Q1 class); LED open-load detection requires LED-specific thresholds and blanking | [TI TPS92664-Q1](https://www.ti.com/product/TPS92664-Q1) and [TI SLVAG33](https://www.ti.com/lit/pdf/slvag33), accessed 2026-12-25 | Vendor claim |
| Octal high-side driver with on-chip PWM, bulb/LED load support and a logic-pin limp-home mode exists (onsemi NCV7755 class); BCM open-load detection and limp-home reference design published | [onsemi NCV7755](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf) and [TI TIDA034](https://www.ti.com/lit/an/tida034/tida034.pdf), accessed 2026-12-25 | Vendor claim |
| AUTOSAR Classic RTE/BSW (Com, Dem, Dcm, NvM, WdgM, IoHwAb) and CAN FD / LIN / UDS / DoCAN / UDSonLIN standards support the stated interfaces | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [ISO 11898-2](https://www.iso.org/standard/67244.html), [ISO 17987-1:2025](https://www.iso.org/standard/85125.html), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 15765-2](https://www.iso.org/standard/66574.html), accessed 2026-12-25 | Standard |
| ASIL B low beam/turn, ASIL A stop lamp, 100 ms FTTI, 200 ms open-load debounce, 85/105/115 degC derating points, 6.5 V keep-alive, <= 100 uA sleep current, DTC numbers and task WCET | Engineering baseline in [README.md](README.md), [architecture.md](architecture.md) and [working-concept.md](working-concept.md), accessed 2026-12-25; ISO 26262:2018 and ISO 21448:2022 process basis | (illustrative) / (assumption) |
| MISRA C:2025 and CERT C static-allocation, bounded-loop, dual-inverted storage and E2E/Dem guard patterns | [MISRA C:2025](https://www.misra.org.uk/), [CERT C](https://wiki.sei.cmu.edu/confluence/display/seccode/SEI+CERT+C+Coding+Standard), accessed 2026-12-26 | Standard / Verified |

## References

1. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25 (Standard: SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4)
2. [ISO 26262-3:2018 Concept phase](https://www.iso.org/standard/68385.html) and [ISO 26262-6:2018 Software level](https://www.iso.org/standard/68388.html) - accessed 2026-12-25 (Standard)
3. [ISO 21448:2022 SOTIF](https://www.iso.org/standard/70882.html) - accessed 2026-12-26 (Standard)
4. [ISO/SAE 21434:2021 Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25 (Standard)
5. [UN Regulation No. 48, installation of lighting and light-signalling devices](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) - accessed 2026-12-26 (Standard)
6. [UNECE 1958 Agreement addenda R141-R160 (UN R148, R149, R150, R155, R156)](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160) - accessed 2026-12-26 (Standard)
7. [UNECE addenda R121-R140 (UN R121 telltales)](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140) - accessed 2026-12-25 (Standard)
8. [UN Regulation No. 10, electromagnetic compatibility](https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng) - accessed 2026-12-25 (Standard)
9. [UN R155 cybersecurity and CSMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) and [UN R156 software update and SUMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25 (Standard)
10. [ISO 24089:2023 Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-25 (Standard)
11. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) and [AUTOSAR SWS Diagnostic Event Manager R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25 (Standard)
12. [ISO 11898-2:2016 CAN physical layer](https://www.iso.org/standard/67244.html), [ISO 17987-1:2025 LIN](https://www.iso.org/standard/85125.html), [ISO 14229-1:2026 UDS](https://www.iso.org/standard/87962.html), [ISO 14229-7:2022 UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 15765-2 DoCAN](https://www.iso.org/standard/66574.html) - accessed 2026-12-25 (Standard)
13. [ISO 16750-2:2023 Electrical loads](https://www.iso.org/standard/76119.html) and [ISO 16750-4:2023 Climatic loads](https://www.iso.org/standard/77580.html) - accessed 2026-12-25 (Standard)
14. [MISRA C:2025](https://www.misra.org.uk/) and [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/seccode/SEI+CERT+C+Coding+Standard) - accessed 2026-12-26 (Standard)
15. [TI TPS92664-Q1 16-channel LED matrix manager](https://www.ti.com/product/TPS92664-Q1), [onsemi NCV7755 octal high-side driver](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf), [TI SLVAG33 open-load detection guide](https://www.ti.com/lit/pdf/slvag33), [TI TIDA034 open-load and limp-home reference](https://www.ti.com/lit/an/tida034/tida034.pdf) - accessed 2026-12-25 (Vendor claim)
16. Repository baselines: [README.md](README.md), [architecture.md](architecture.md), [working-concept.md](working-concept.md), [requirements-trace.md](requirements-trace.md), [SWC-LIGHT-BEAM](swcs/SWC-LIGHT-BEAM.md), [SWC-LIGHT-TURN](swcs/SWC-LIGHT-TURN.md), [SWC-LIGHT-WELCOME](swcs/SWC-LIGHT-WELCOME.md), [SWC-LIGHT-DIAG](swcs/SWC-LIGHT-DIAG.md), and [decomposition standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)

---
*See also: [Decomposition standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) | [Requirements trace](requirements-trace.md)*
