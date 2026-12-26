# Level Chain - ECU-BODY-HLD Headlamp Driver (Body / ECU)

**Status:** Draft (illustrative engineering baseline; confirm ASIL allocation, FTTI, DTC numbers and thresholds against the vehicle HARA, LED module BOM and driver IC datasheets)  
**Owner:** Body domain / headlamp driver ECU engineering  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**ECU / SWCs:** `ECU-BODY-HLD` with `SWC-HL-BEAM`, `SWC-HL-DIAG`  
**Canonical anchors:** `REQ-BODY-EXT-011..045`, `SCN-BODY-EXT-011..030`, `REQ-HLD-BEAM-001..010`, `REQ-HLD-DIAG-001..010`, `SCN-HLD-BEAM-001..006`, `SCN-HLD-DIAG-001..006`, `IF-HLD-BEAM-001..008`, `IF-HLD-DIAG-001..008`, `IF-BCM-LIGHT-001`, `IF-BCM-LIGHT-002`, `REQ-BODY-SYS-005`, `-020`, `-021`, `-023`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1, ISO 26262:2018, ISO 21448:2022, ISO/SAE 21434:2021, MISRA C:2025, CERT C, AUTOSAR Classic, ISO 14229, ISO 11898, ISO 17987, ISO 16750-2). Sources accessed 2026-12-25/26.

## Scope, Assumptions and Chain Record Index

ECU-BODY-HLD executes BCM headlamp mode decisions (low beam, high beam, DRL, front position and optional matrix/AFS segments) on a local MOSFET/LED driver power stage, monitors channel electrical and thermal health, and provides a defined fail-safe and hardware-assisted limp-home path. The safety baseline is a Safety Element out of Context (SEooC) assumption: ASIL A local drive and diagnostic-monitor path under decomposition with an independent BCM/SBC limp-home safety element, QM for DRL/position/comfort diagnostics, and ISO 21448:2022 SOTIF treatment for unintended high-beam glare and implausible matrix patterns; body-level low-beam requirements carry an ASIL B illustrative baseline that must be reconciled in the vehicle HARA. Non-goals are switch/rain-light sensing and automatic light arbitration (BCM), turn/stop/rear lamp drive (sibling [ECU-BODY-LIGHT](../lighting-driver/README.md)), telltale rendering (cluster) and BSW diagnostic transport implementation.

All ASIL assignments, FTTI, DTC numbers, currents, debounce counts, thermal thresholds, WCET and RAM/ROM figures are marked `(illustrative)` or `(assumption)` unless directly cited from a standard or public datasheet in `## References`. The mapping of chain IDs to SWCs uses suffix `-001` = `SWC-HL-BEAM` and `-002` = `SWC-HL-DIAG` for the `SYS1-HLD`, `SYS2-HLD`, `HWE-HLD`, `SWE1-HLD`, `SWE2-HLD`, `SWE3-HLD` and `SWE4-HLD` families.

| Chain record ID | Scope / table | Primary canonical trace |
|---|---|---|
| CH-HLD-001 | Domain Requirements (DOM) | REQ-BODY-EXT-011, REQ-BODY-EXT-035, REQ-BODY-EXT-043 |
| CH-HLD-002 | Functional and Algorithmic Requirements (FR / ALG) | REQ-HLD-BEAM-001, REQ-HLD-DIAG-001, REQ-BODY-EXT-013 |
| CH-HLD-003 | Non-Functional Requirements (NFR) | REQ-BODY-EXT-032, REQ-BODY-EXT-044, REQ-BODY-SYS-005 |
| CH-HLD-004 | Interface Requirements (IF) | IF-BCM-LIGHT-001, IF-BCM-LIGHT-002, IF-HLD-BEAM-001, IF-HLD-DIAG-004 |
| CH-HLD-005 | Safety Requirements (ISO 26262) | REQ-BODY-EXT-023, REQ-BODY-EXT-032, REQ-BODY-EXT-033, REQ-BODY-EXT-035 |
| CH-HLD-006 | Hardware Requirements (HWE) | REQ-BODY-EXT-031, REQ-BODY-EXT-033, REQ-BODY-EXT-034, IF-HLD-DIAG-001 |
| CH-HLD-007 | System-Level Requirements (SYS.1 / SYS.2 / SYS.3) | REQ-BODY-EXT-011, REQ-BODY-EXT-018, REQ-BODY-EXT-023, REQ-BODY-EXT-028 |
| CH-HLD-008 | Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4) | REQ-HLD-BEAM-001, REQ-HLD-BEAM-007, REQ-HLD-DIAG-001, REQ-HLD-DIAG-004 |
| CH-HLD-009 | Security Requirements (ISO/SAE 21434) | REQ-BODY-EXT-029, REQ-BODY-EXT-031, REQ-BODY-EXT-045 |
| CH-HLD-010 | Functional / Algorithmic Chain | REQ-HLD-BEAM-001..010, REQ-HLD-DIAG-001..010 |
| CH-HLD-011 | Safety Chain (ISO 26262) | REQ-BODY-EXT-022, REQ-BODY-EXT-032, REQ-BODY-EXT-033, REQ-BODY-EXT-035 |
| CH-HLD-012 | Non-Functional / Interface Chain | IF-HLD-BEAM-001, IF-HLD-DIAG-006, REQ-BODY-EXT-032, REQ-BODY-EXT-044 |
| CH-HLD-013 | Hardware and Domain Chain | REQ-BODY-EXT-023, REQ-BODY-EXT-031, REQ-BODY-EXT-034, REQ-BODY-SYS-021 |

## Domain Requirements (DOM)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-HLD-001 | DOM | Headlamp installation and photometric behaviour shall comply with UN R48, UN R148 (light-signalling) and UN R149 (road illumination, including dipped-beam failure signal paragraph 4.13), with UN R121 telltale colours (Standard, accessed 2026-12-25) | Legal type approval of installed headlamps and driver information | QM / High | REQ-BODY-EXT-011, REQ-BODY-EXT-018, REQ-BODY-EXT-035, REQ-BODY-EXT-042 | Regulatory review and vehicle type-approval test | SCN-BODY-EXT-011, SCN-BODY-EXT-023 |
| DOM-HLD-002 | DOM | The headlamp driver shall execute automatic dipped-beam activation decisions of the BCM within the UN R48 Annex 13 response envelope of 2 s, with an OEM ECU target of 300 ms (illustrative), and shall execute high-beam inhibit and AFS/matrix fallback patterns from the BCM/headlamp controller without local sensor arbitration | Conspicuity and glare avoidance; clear BCM/ECU responsibility split | ASIL A (assumption) / High | REQ-BODY-EXT-011, REQ-BODY-EXT-036, REQ-BODY-EXT-037, REQ-BODY-EXT-038, REQ-BODY-EXT-043, REQ-HLD-BEAM-001 | HIL timing test with BCM stimulus and vehicle test | SCN-BODY-EXT-011, SCN-BODY-EXT-012, SCN-HLD-BEAM-001 |
| DOM-HLD-003 | DOM | Body-domain power policy shall bound headlamp driver quiescent current (<= 100 uA at 12 V and 23 degC, illustrative) and shed non-essential DRL/matrix loads under low voltage, while preserving the regulated dipped-beam failure and limp-home concept (`REQ-BODY-EXT-026`, `REQ-BODY-EXT-035`, `REQ-BODY-EXT-044`, `REQ-BODY-SYS-005`) | Prevent battery drain while maintaining minimum road illumination | QM / ASIL A limp-home (assumption) / High | REQ-BODY-EXT-026, REQ-BODY-EXT-035, REQ-BODY-EXT-044, REQ-BODY-SYS-005 | Bench quiescent measurement and HIL low-voltage test | SCN-BODY-EXT-017, SCN-BODY-EXT-025 |
| DOM-HLD-004 | DOM | In the baseline topology the BCM is the LIN master for `IF-BCM-LIGHT-001/002` and node discovery/auto-addressing; the CAN FD variant maps the same content with AUTOSAR E2E protection, and address-dependent headlamp channels remain disabled until node identity is verified (`REQ-BODY-EXT-031`) | Correct left/right headlamp allocation after node replacement | QM / High | REQ-BODY-EXT-029, REQ-BODY-EXT-031, REQ-BODY-SYS-021, IF-BCM-LIGHT-001 | HIL node-swap and duplicate-address injection | SCN-BODY-EXT-024, SCN-BODY-EXT-028 |

## Functional and Algorithmic Requirements (FR / ALG)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-HLD-001 | SWE.1 / SWE.3 | BEAM shall apply integrity-checked lamp modes (low beam, high beam, DRL, front position, matrix/AFS pattern) with precedence safe state > derating > limp-home > low beam > high beam > AFS pattern > DRL > position, PWM soft-start 100 ms cold / 50 ms warm, fade-out 150 ms and integer voltage compensation `duty_cmd = clamp(duty_nom * 13500 / supply_mv, duty_min, 100)` (illustrative) | Bound inrush and hold photometric output across 9-16 V (ISO 16750-2:2023 code C) | ASIL A (assumption) / High | REQ-BODY-EXT-011, REQ-BODY-EXT-013, REQ-BODY-EXT-014, REQ-BODY-EXT-018, REQ-HLD-BEAM-001..006 | Unit test and bench supply sweep | SCN-HLD-BEAM-001, SCN-HLD-BEAM-003 |
| ALG-HLD-002 | SWE.1 / SWE.3 | BEAM shall permit high beam only while low beam is active, no high-beam inhibit is asserted and command validity holds; it shall extinguish all high-beam channels simultaneously within 50 ms (illustrative) of dip or inhibit and fall back to a defined uniform low-beam/position pattern on invalid AFS pattern data (SOTIF glare concern) | Prevent glare from unintended main beam or implausible matrix pattern | ASIL A (assumption); SOTIF / High | REQ-BODY-EXT-018, REQ-BODY-EXT-043, REQ-HLD-BEAM-003, REQ-HLD-BEAM-009 | SIL interlock and pattern fuzz, HIL inhibit test | SCN-BODY-EXT-015, SCN-HLD-BEAM-002, SCN-HLD-BEAM-006 |
| ALG-HLD-003 | SWE.1 / SWE.3 | DIAG shall detect LED open-load (average current < 40 mA while commanded ON, 2 blanking cycles plus 10 x 20 ms debounce = 200 ms, illustrative), short-to-ground/short-to-battery/overcurrent (hardware comparator or driver fault flag plus 2 task confirmations = 40 ms, illustrative) and off-state cold-diagnosis pulses only on configured channels | Avoid false DTCs from LED dynamic behaviour and contain faults per channel (PP-BODY-002) | ASIL A (assumption) / High | REQ-BODY-EXT-022, REQ-BODY-EXT-033, REQ-HLD-DIAG-001, REQ-HLD-DIAG-002, REQ-HLD-DIAG-003 | Unit test, bench valid-load matrix and fault injection | SCN-HLD-DIAG-001, SCN-HLD-DIAG-002 |
| ALG-HLD-004 | SWE.1 / SWE.3 | DIAG shall apply a static const piecewise-linear thermal derating curve from board NTC and driver die temperature (85 degC start to 30 % critical low-beam floor at 115 degC board, shutdown at 115 degC board or 150 degC die, hysteresis 5-10 K and retry limit 3; illustrative), shedding DRL/matrix before low beam | Prevent LED/driver overheating while preserving minimum regulated visibility | ASIL A (assumption) / High | REQ-BODY-EXT-034, REQ-HLD-DIAG-004, IF-HLD-DIAG-006 | Thermal chamber test and unit test | SCN-HLD-DIAG-003 |
| ALG-HLD-005 | SWE.1 / SWE.3 | On request timeout (100 ms hold, illustrative), invalid E2E CRC/counter or LIN checksum, supply below 6.5 V keep-alive or above 18 V cut-off (illustrative), or driver serial link loss, BEAM plus the CDD shall enter the defined fail-safe within 100 ms (illustrative) with non-safety loads OFF and hardware limp-home low beam/position available while supply is above keep-alive | Satisfy fail-safe state and limp-home visibility (`REQ-BODY-EXT-032`, `REQ-BODY-EXT-035`) | ASIL A (assumption) / High | REQ-BODY-EXT-023, REQ-BODY-EXT-027, REQ-BODY-EXT-032, REQ-BODY-EXT-035, REQ-HLD-BEAM-007, REQ-HLD-BEAM-008, REQ-HLD-DIAG-005 | HIL timeout, supply and serial-link fault injection | SCN-HLD-BEAM-004, SCN-HLD-DIAG-004 |

## Non-Functional Requirements (NFR)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-HLD-001 | SYS.1 / SYS.2 | Vehicle-level low-beam command-to-ramp start <= 20 ms and full current <= 300 ms including soft-start (illustrative), inside the 2 s UN R48 Annex 13 automatic dipped-beam limit (Standard); high-beam extinguish <= 50 ms and fault/telltale status update <= 200 ms after debounce (illustrative) | Regulatory response and driver warning latency | ASIL A (assumption) / High | REQ-BODY-EXT-011, REQ-BODY-EXT-018, REQ-BODY-EXT-022, REQ-BODY-EXT-036, REQ-HLD-BEAM-001, REQ-HLD-BEAM-003 | HIL timing and bench current waveform | SCN-HLD-BEAM-001, SCN-HLD-BEAM-002 |
| NFR-HLD-002 | SYS.2 / SWE.3 | FTTI for critical headlamp channels shall be one 10 ms control cycle plus driver blanking (illustrative); fail-safe within 100 ms of communication or supply loss (illustrative); WCET budgets `OsTask_HldFast` <= 2 ms/10 ms, `OsTask_Beam` <= 3 ms/20 ms, `OsTask_Diag` <= 4 ms/20 ms, `OsTask_Slow` <= 5 ms/100 ms, fault ISR <= 20 us (illustrative) | Deterministic real-time reaction and ISO 26262 timing margin | ASIL A (assumption) / High | REQ-BODY-EXT-032, REQ-BODY-SYS-020, REQ-HLD-DIAG-001 | Worst-case timing analysis and HIL fault injection | SCN-HLD-BEAM-004, SCN-HLD-DIAG-001 |
| NFR-HLD-003 | HWE / SWE.3 | SLEEP quiescent current <= 100 uA per ECU at 12 V and 23 degC (illustrative), no dynamic memory allocation in safety-related units, static buffers only, static const calibration and thermal/derating tables in Flash | Battery quiescent budget and freedom from heap fragmentation | QM / High | REQ-BODY-EXT-044, REQ-BODY-SYS-005, REQ-HLD-BEAM-010 | Bench sleep-current measurement and static analysis | SCN-HLD-BEAM-006, SCN-BODY-EXT-026 |
| NFR-HLD-004 | SWE.3 / SWE.4 | Mixed-criticality partitioning shall isolate ASIL-assumed BEAM/CDD/monitor runnables from QM workshop/EOL and comfort runnables by MPU/OS partition (illustrative), with MC/DC coverage for ASIL-assumed units per ISO 26262-6 and UN R10 EMC immunity | Freedom from interference and no unintended lamp state under EMC stress | ASIL A (assumption) / High | REQ-BODY-EXT-026, REQ-BODY-SYS-021, REQ-HLD-DIAG-003, REQ-HLD-DIAG-008 | Static analysis, MC/DC unit test and UN R10 EMC test | SCN-HLD-DIAG-002, SCN-HLD-DIAG-005 |

## Interface Requirements (IF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-HLD-001 | SYS.2 / SWE.2 | Baseline LIN sub-bus (ISO 17987) shall carry `IF-BCM-LIGHT-001` headlamp requests and `IF-BCM-LIGHT-002` feedback at 100 ms period with 1 s timeout (illustrative) and LIN identifier/checksum supervision; CAN FD variant (ISO 11898-1/2) shall carry the same content with AUTOSAR E2E CRC, sequence counter and data ID | Detect corrupted or stale requests before actuation | ASIL A (assumption) / High | IF-BCM-LIGHT-001, IF-BCM-LIGHT-002, REQ-BODY-EXT-027, REQ-BODY-EXT-029, REQ-BODY-SYS-021, IF-HLD-BEAM-001 | HIL bus fault injection and E2E conformance test | SCN-HLD-BEAM-004, SCN-HLD-DIAG-006 |
| IF-HLD-002 | SYS.2 / SWE.2 | BEAM ports `IF-HLD-BEAM-001..008` and DIAG ports `IF-HLD-DIAG-001..008` shall map to AUTOSAR RTE/VFB ports and the Headlamp Control CDD, with fixed channel priority: safe state > derating cap > limp-home > BEAM safety lamps > DRL/position > time-limited 0x2F/EOL override | Deterministic arbitration of shared headlamp channels | ASIL A (assumption) / High | IF-HLD-BEAM-005, IF-HLD-DIAG-005, IF-HLD-DIAG-006, REQ-HLD-BEAM-002, REQ-HLD-DIAG-008 | Integration test through RTE and CDD | SCN-HLD-BEAM-005, SCN-HLD-DIAG-003 |
| IF-HLD-003 | SYS.2 / SWE.2 | SPI/UART LED driver and constant-current buck control plus shunt current-sense, board NTC, driver die temperature and KL30 divider feedback shall include CRC/heartbeat supervision and a hardware fault pin into the fault ISR | Timely detection of driver link loss and electrical faults | ASIL A (assumption) / High | IF-HLD-DIAG-001, IF-HLD-DIAG-002, IF-HLD-DIAG-003, REQ-BODY-EXT-033, REQ-BODY-EXT-034 | Bench fault-pin and serial-link injection | SCN-HLD-DIAG-001, SCN-HLD-BEAM-006 |
| IF-HLD-004 | SWE.1 / SWE.2 | `IF-HLD-DIAG-004` (`DiagEventDem`) shall report debounced events to AUTOSAR Dem with operation cycle, severity and freeze-frame snapshot (supply voltage, board/die temperature, commanded and measured current), and `IF-HLD-DIAG-005` (`FaultStatusBroadcast`) shall publish confirmed faults to BEAM and `IF-BCM-LIGHT-002` | Traceable DTC healing and consistent lamp-failure information | ASIL A / QM (assumption) / High | IF-HLD-DIAG-004, IF-HLD-DIAG-005, REQ-BODY-EXT-022, REQ-BODY-EXT-028, REQ-HLD-DIAG-006 | Dem/Dcm integration test and UDS 0x19 read | SCN-HLD-DIAG-001, SCN-HLD-DIAG-005 |
| IF-HLD-005 | SWE.1 / SWE.4 | UDS services over CAN FD ISO-TP (ISO 15765-2) or LIN (ISO 14229-7) shall support 0x10, 0x11, 0x14, 0x19, 0x22, 0x27/0x29, 0x2E, 0x2F, 0x31, 0x3E and 0x85; 0x2F override and 0x31 EOL lamp test shall be standstill-, supply-, security- and safety-interlocked and time-limited (30 s illustrative) | Workshop serviceability without compromising road safety or production lock | QM / High | IF-HLD-DIAG-007, REQ-BODY-EXT-028, REQ-BODY-EXT-045, REQ-HLD-DIAG-007, REQ-HLD-DIAG-008 | UDS conformance and negative-response test | SCN-HLD-DIAG-005 |

## Safety Requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-HLD-001 | SYS.1 | Safety Goal SG-HLD-01 (SEooC assumption): avoid unintended loss of dipped beam and avoid unintended high-beam glare within the vehicle-level FTTI; ASIL A local drive path under decomposition with an independent BCM/SBC limp-home element, to be confirmed against the body-level ASIL B low-beam goal in the vehicle HARA | HARA: reduced forward visibility and glare hazard | ASIL A (assumption); body baseline ASIL B (illustrative) / High | REQ-BODY-EXT-013, REQ-BODY-EXT-018, REQ-BODY-EXT-032, REQ-BODY-EXT-035 | HARA, FTA/FMEA and vehicle fault-injection test | SCN-BODY-EXT-011, SCN-BODY-EXT-023 |
| SF-HLD-002 | SYS.2 | TSR: allocate E2E/timeout supervision, supply and thermal monitoring, current-feedback plausibility, independent hardware limp-home and hardware-disable gate; on loss of valid BCM requests or supply below 6.5 V (illustrative), enter defined fail-safe within 100 ms (illustrative) with non-safety loads OFF | ISO 26262 Part 3/4 TSR decomposition and FTTI allocation | ASIL A (assumption) / High | REQ-BODY-EXT-023, REQ-BODY-EXT-027, REQ-BODY-EXT-032, REQ-BODY-SYS-020, REQ-HLD-BEAM-007, REQ-HLD-BEAM-008 | HIL fault injection and FTA/FFI analysis | SCN-HLD-BEAM-004, SCN-HLD-DIAG-004 |
| SF-HLD-003 | SWE.1 | SSR: BEAM and DIAG shall verify E2E CRC/counter or LIN checksum before using a command, validate range and freshness, confirm open/short and thermal faults with blanking/debounce and report Dem events without disabling unaffected channels (fault containment) | ISO 26262 Part 6 software safety requirements | ASIL A (assumption) / High | REQ-BODY-EXT-033, REQ-BODY-EXT-034, REQ-HLD-BEAM-007, REQ-HLD-DIAG-001, REQ-HLD-DIAG-002, REQ-HLD-DIAG-004 | SIL/unit fault-injection test | SCN-HLD-DIAG-001, SCN-HLD-DIAG-003 |
| SF-HLD-004 | SWE.3 | Module safety mechanism: CDD priority arbiter enforces safe state > derating > limp-home > BEAM lamps, applies dual-inverted safety enable storage and static const thermal/valid-load curves; DIAG maintains per-channel debounce counters and a bounded thermal retry counter | Independent monitoring and safe-state priority | ASIL A (assumption) / High | REQ-HLD-BEAM-002, REQ-HLD-BEAM-008, REQ-HLD-DIAG-003, REQ-HLD-DIAG-004 | Unit test with fault injection and MPU partition check | SCN-HLD-BEAM-004, SCN-HLD-DIAG-003 |
| SF-HLD-005 | SWE.4 | Code-level safety guard: reject actuation unless E2E CRC and counter delta are valid, dual-inverted enable words agree, supply is inside the diagnostic window, fault mask does not intersect command mask, thermal ceiling is applied and high-beam inhibit is clear; otherwise drive safe state and report via Dem with `(void)`-cast status consumption | Defensive implementation per MISRA C:2025 / CERT C and ISO 26262 Part 6 Annex D/E | ASIL A (assumption) / High | REQ-HLD-BEAM-003, REQ-HLD-BEAM-007, REQ-HLD-DIAG-001, REQ-HLD-DIAG-002, REQ-HLD-DIAG-004 | Static analysis, MC/DC unit test and code review | SCN-HLD-BEAM-002, SCN-HLD-DIAG-001 |
| SF-HLD-006 | HWE | Hardware safety mechanism: lockstep core in ASIL-capable variants, clock/RAM monitoring, SBC watchdog, driver fault pins, current-sense comparators and a discrete hardware limp-home path from BCM/SBC to constant-current and high-side enable pins (vendor device-class precedent: [onsemi NCV7755](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf), accessed 2026-12-25) | Independent hardware-safe path when MCU or serial control fails | ASIL A (assumption) / High | REQ-BODY-EXT-023, REQ-BODY-EXT-032, REQ-BODY-EXT-034, REQ-BODY-SYS-021, IF-HLD-BEAM-007 | Bench limp-home activation and watchdog fault injection | SCN-HLD-BEAM-004, SCN-BODY-EXT-018 |

## Hardware Requirements (HWE)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-HLD-001 | HWE.1 | Three power-stage classes under one supervision layer: N-channel MOSFET constant-current buck drivers for low/high beam CH1-CH2, high-side MOSFET switches with PWM for DRL/position CH3-CH4, and an optional SPI/UART LED matrix manager for CH5..CHn (16-channel 10-bit PWM class; vendor: [TI TPS92664-Q1](https://www.ti.com/product/TPS92664-Q1), accessed 2026-12-25) (illustrative channel map) | Support regulated LED strings and switched lamp loads with per-channel diagnostics | ASIL A (assumption) / High | REQ-BODY-EXT-013, REQ-BODY-EXT-014, REQ-BODY-EXT-018, REQ-BODY-EXT-033, REQ-HLD-BEAM-001, REQ-HLD-BEAM-005 | Schematic inspection and bench channel-load test | SCN-HLD-BEAM-001, SCN-HLD-DIAG-001 |
| HWE-HLD-002 | HWE.2 | Per-channel shunt/current-sense amplifier outputs, driver fault flags, board NTC near MOSFET stages, driver die-temperature readout and KL30/internal-rail dividers shall feed ADC/DIO inputs (4-12 ADC and 2-8 DIO illustrative) with validity and range checks | Provide measurands for open/short, thermal derating and supply gating | ASIL A (assumption) / High | REQ-BODY-EXT-022, REQ-BODY-EXT-033, REQ-BODY-EXT-034, IF-HLD-DIAG-001, IF-HLD-DIAG-002, IF-HLD-DIAG-003, REQ-HLD-DIAG-001 | Bench current/temperature sweep and ADC calibration | SCN-HLD-DIAG-001, SCN-HLD-DIAG-003 |
| HWE-HLD-003 | HWE.3 | KL30/SBC/PMIC power stage shall support 9-16 V operating range (ISO 16750-2:2023 code C, Standard), defined cold-crank and load-dump transients, 6.5 V keep-alive and 18 V cut-off thresholds (illustrative), and a hardware limp-home discrete path that keeps low beam/position available above keep-alive | Safe hardware behaviour under electrical stress and control-path loss | ASIL A (assumption) / High | REQ-BODY-EXT-023, REQ-BODY-EXT-026, REQ-BODY-EXT-032, REQ-BODY-SYS-002, REQ-HLD-BEAM-008, IF-HLD-BEAM-007 | Bench supply transient and limp-home test | SCN-HLD-BEAM-004, SCN-HLD-DIAG-004 |
| HWE-HLD-004 | HWE.1-HWE.3 | Baseline LIN transceiver (ISO 17987), CAN FD transceiver variant (ISO 11898-2), secured SWD/JTAG, lockstep MCU with MPU in ASIL-capable variants, hardware timer for PWM phase, and harness/fuse/PCB copper sized for worst-case simultaneous headlamp load (illustrative) shall meet UN R10 EMC and ISO 16750-4 climatic load codes | EMC immunity, debug security and electrical robustness of the ECU | ASIL A (assumption) / High | REQ-BODY-EXT-026, REQ-BODY-EXT-029, REQ-BODY-SYS-021, REQ-HLD-DIAG-007 | EMC test, thermal cycling and hardware inspection | SCN-HLD-DIAG-002, SCN-HLD-DIAG-004 |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-HLD-001 | SYS.1 | Vehicle-level low beam, high beam, DRL and front position functions shall be executed by ECU-BODY-HLD on valid BCM commands with low-beam target current reached within 300 ms (illustrative), high beam extinguished within 50 ms of dip/inhibit (illustrative), and DRL suppressed when low beam or front fog is active | Customer-visible headlamp performance and UN R48/R149 compliance | ASIL A local (assumption), QM DRL/position / High | REQ-BODY-EXT-011, REQ-BODY-EXT-012, REQ-BODY-EXT-013, REQ-BODY-EXT-014, REQ-BODY-EXT-015, REQ-BODY-EXT-018, REQ-BODY-EXT-036, REQ-HLD-BEAM-001..005 | HIL and vehicle functional test | SCN-BODY-EXT-012, SCN-HLD-BEAM-001, SCN-HLD-BEAM-002, SCN-HLD-BEAM-005 |
| SYS1-HLD-002 | SYS.1 | Vehicle-level matrix/AFS pattern execution shall follow BCM/headlamp-controller decisions and fall back to a defined uniform low-beam/position pattern on invalid pattern data or link loss, avoiding unintended glare as a SOTIF concern | Glare mitigation under functional insufficiency (ISO 21448:2022) | QM / SOTIF / High | REQ-BODY-EXT-043, REQ-BODY-EXT-022, REQ-HLD-BEAM-003, REQ-HLD-BEAM-009 | HIL pattern fuzz and vehicle glare review | SCN-BODY-EXT-022, SCN-HLD-BEAM-006 |
| SYS1-HLD-003 | SYS.1 | Vehicle-level dipped-beam failure indication and minimum visibility shall be maintained on open/short, thermal shutdown or communication loss, with dipped-beam failure signal/telltale per UN R149 paragraph 4.13 (Standard) and UN R121 colours | Regulatory minimum visibility and driver information | ASIL A (assumption) / High | REQ-BODY-EXT-022, REQ-BODY-EXT-032, REQ-BODY-EXT-033, REQ-BODY-EXT-034, REQ-BODY-EXT-035, REQ-BODY-EXT-042, REQ-HLD-DIAG-001, REQ-HLD-DIAG-004 | Vehicle fault-injection and telltale test | SCN-BODY-EXT-023, SCN-HLD-DIAG-001, SCN-HLD-DIAG-003 |
| SYS2-HLD-001 | SYS.2 | Allocate command supervision, mode precedence, cold/warm lamp ramps, voltage compensation, high-beam inhibit and hardware limp-home sequencing to ECU-BODY-HLD `SWC-HL-BEAM` plus CDD; BCM owns arbitration and LIN mastership with FTTI <= 100 ms (illustrative) | ASPICE 4.1 SYS.2/SYS.3 allocation with hardware/software safety gates | ASIL A (assumption) / High | REQ-BODY-EXT-023, REQ-BODY-EXT-027, REQ-BODY-EXT-031, REQ-BODY-EXT-032, REQ-BODY-SYS-006, REQ-BODY-SYS-007, REQ-HLD-BEAM-001, REQ-HLD-BEAM-008, IF-BCM-LIGHT-001 | System architecture review and HIL fault injection | SCN-HLD-BEAM-004, SCN-HLD-DIAG-006 |
| SYS2-HLD-002 | SYS.2 | Allocate open/short detection, thermal derating/shutdown, supply gating, Dem/DTC, UDS/EOL, LIN identity and plausibility checks to `SWC-HL-DIAG`, with ASIL-assumed monitor partition for critical channels and QM partition for workshop diagnostics (illustrative); diagnostic freeze outside 9-16 V | System-level diagnostic responsibility and false-DTC suppression | ASIL A / QM (assumption) / High | REQ-BODY-EXT-028, REQ-BODY-EXT-031, REQ-BODY-EXT-033, REQ-BODY-EXT-034, REQ-BODY-EXT-045, REQ-BODY-SYS-008, REQ-BODY-SYS-012, REQ-HLD-DIAG-001, REQ-HLD-DIAG-004 | HIL diagnostic conformance and fault-injection test | SCN-HLD-DIAG-001, SCN-HLD-DIAG-003, SCN-HLD-DIAG-005 |
| SYS2-HLD-003 | SYS.2 | Allocate SLEEP/STANDBY/RUN/LIMP-HOME power modes and wake handling to SBC/EcuM with quiescent target <= 100 uA (illustrative) and wake on LIN, CAN FD partial networking or KL15 (assumption) | Body power policy and battery protection | QM / ASIL A limp-home (assumption) / High | REQ-BODY-EXT-025, REQ-BODY-EXT-044, REQ-BODY-SYS-001, REQ-BODY-SYS-005, REQ-HLD-BEAM-010 | HIL sleep/wake and bench quiescent measurement | SCN-BODY-EXT-020, SCN-BODY-EXT-026, SCN-HLD-BEAM-006 |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-HLD-001 | SWE.1 | BEAM software shall validate `IF-HLD-BEAM-001`, `-002`, `-004` CRC/NvM fallback and command freshness, execute mode precedence/ramps/voltage compensation/high-beam inhibit, and publish `IF-HLD-BEAM-006` with E2E protection on safety-relevant signals | Software requirements for safe headlamp execution | ASIL A (assumption) / High | REQ-HLD-BEAM-001..010, IF-HLD-BEAM-001, IF-HLD-BEAM-006 | SIL/unit test and static inspection | SCN-HLD-BEAM-001, SCN-HLD-BEAM-004 |
| SWE1-HLD-002 | SWE.1 | DIAG software shall implement open/short monitors, blanking/cold-diagnosis gating, static const thermal derating/shutdown with hysteresis and retry, supply classification, plausibility check, Dem event reporting with freeze frames, UDS/EOL preconditions and node identity checks | Software safety and diagnostic requirements | ASIL A / QM (assumption) / High | REQ-HLD-DIAG-001..010, IF-HLD-DIAG-004, IF-HLD-DIAG-007, IF-HLD-DIAG-008 | SIL/unit test and Dem/Dcm integration test | SCN-HLD-DIAG-001, SCN-HLD-DIAG-003, SCN-HLD-DIAG-005 |
| SWE2-HLD-001 | SWE.2 | AUTOSAR Classic architecture shall map BEAM and DIAG to RTE/VFB ports on BSW Com/CanIf/LinIf, Dcm, Dem/FiM, NvM, WdgM, IoHwAb/Adc/Pwm/Dio/Spi/Gpt and the Headlamp Control CDD, with `OsTask_HldFast` 10 ms, `OsTask_Beam`/`OsTask_Diag` 20 ms and `OsTask_Slow` 100 ms (illustrative) | ASPICE 4.1 SWE.2 architecture allocation and timing partitions | ASIL A / QM (assumption) / High | IF-HLD-BEAM-005, IF-HLD-DIAG-006, REQ-BODY-SYS-021, REQ-HLD-BEAM-010 | Integration test and OS/MPU configuration audit | SCN-HLD-BEAM-001, SCN-HLD-DIAG-003 |
| SWE2-HLD-002 | SWE.2 | CDD architecture shall own all MOSFET/PWM/LED driver register writes, enforce fixed channel priority, route fault ISR feedback to DIAG, publish `DeratingCmd` and `ChannelShutdownCmd` with highest priority, and isolate QM workshop/UDS runnables from ASIL-assumed runnables | Bounded-latency fault reaction and freedom from interference | ASIL A (assumption) / High | IF-HLD-BEAM-005, IF-HLD-BEAM-007, IF-HLD-DIAG-006, REQ-BODY-SYS-021, REQ-HLD-DIAG-008 | Integration and ISR-to-CDD latency test | SCN-HLD-DIAG-001, SCN-HLD-BEAM-004 |
| SWE3-HLD-001 | SWE.3 | `HldBeam_MainFunction` (20 ms, illustrative) shall implement lamp-mode state, CRC/NvM fallback, cold/warm ramp and integer voltage compensation, return codes `HLD_OK`, `HLD_ERR_E2E`, `HLD_ERR_CFG`, `HLD_ERR_SUPPLY`, `HLD_ERR_FAULT`, `HLD_ERR_PATTERN`, and emit `LampChCtrl` only when channel ownership and derating ceiling permit | Detailed design of BEAM runnable and error handling | ASIL A (assumption) / High | REQ-HLD-BEAM-001, REQ-HLD-BEAM-003, REQ-HLD-BEAM-006, REQ-HLD-BEAM-007, REQ-HLD-BEAM-009 | Unit test and detailed-design inspection | SCN-HLD-BEAM-001, SCN-HLD-BEAM-003 |
| SWE3-HLD-002 | SWE.3 | `HldDiag_MainFunction` (20 ms, illustrative) shall hold static per-channel blanking, open/short debounce arrays, static const thermal curve, hysteresis/retry counters and supply-window gating, and emit `DeratingCmd`, `ChannelShutdownCmd`, `FaultStatusBroadcast` and Dem events with defined return codes | Detailed design of open-load/short and thermal protection | ASIL A (assumption) / High | REQ-HLD-DIAG-001, REQ-HLD-DIAG-002, REQ-HLD-DIAG-004, REQ-HLD-DIAG-005, REQ-HLD-DIAG-006 | Unit test, MC/DC and fault-injection test | SCN-HLD-DIAG-001, SCN-HLD-DIAG-003 |
| SWE4-HLD-001 | SWE.4 | BEAM C implementation shall use static const calibration/NvM fallback tables, bounded loops, explicit initialization and `(void)`-cast Dem/E2E status consumption; no dynamic allocation, no unbounded recursion, saturation before PWM register writes | MISRA C:2025 / CERT C robustness of ASIL-assumed code | ASIL A (assumption) / High | REQ-HLD-BEAM-003, REQ-HLD-BEAM-006, REQ-HLD-BEAM-007, REQ-HLD-BEAM-009 | Static analysis, MC/DC unit test and code review | SCN-HLD-BEAM-003, SCN-HLD-BEAM-004 |
| SWE4-HLD-002 | SWE.4 | DIAG and CDD C implementation shall verify E2E CRC/counter, dual-inverted safety enable words (`u16_EnableGate` and complement), supply window, blanking/debounce counters, static const thermal curve and fault-mask disjointness before any lamp setpoint write, with Dem reporting on every rejected path | MISRA C:2025 / CERT C defensive guards for open/short, thermal derating and safe-state actuation | ASIL A (assumption) / High | REQ-HLD-DIAG-001, REQ-HLD-DIAG-002, REQ-HLD-DIAG-004, REQ-HLD-DIAG-007, REQ-BODY-EXT-033 | Static analysis, MC/DC unit test and fault-injection test | SCN-HLD-DIAG-001, SCN-HLD-DIAG-003, SCN-HLD-DIAG-004 |

## Security Requirements (ISO/SAE 21434)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-HLD-001 | SYS.2 / SWE.1 | Diagnostic write services (0x2E coding, 0x2F actuator control, 0x31 EOL routine, 0x14 DTC clear) and LIN re-addressing shall be rejected unless Dcm SecurityAccess (0x27) or Authentication (0x29) succeeded, with session timeout, attempt lockout and production lock after EOL | Prevent unauthorized headlamp manipulation and tampering (UN R155 interface constraint) | QM / High | REQ-BODY-EXT-029, REQ-BODY-EXT-045, REQ-HLD-DIAG-007, REQ-HLD-DIAG-008, REQ-HLD-DIAG-009 | Negative-response UDS test and security audit | SCN-HLD-DIAG-005, SCN-HLD-DIAG-006 |
| SEC-HLD-002 | SYS.2 / SWE.1 | Headlamp requests shall be accepted only from authorized senders/message IDs with CAN FD E2E CRC/counter/data ID or LIN identifier/checksum and plausibility; malformed, replayed or unrecognized frames shall be rejected, counted and logged without changing safety lamp state | Protect against spoofed commands that could create darkness or glare | ASIL A (assumption) / High | REQ-BODY-EXT-029, REQ-BODY-SYS-021, REQ-HLD-BEAM-007, REQ-HLD-BEAM-009 | HIL spoofing/fuzzing and E2E test | SCN-HLD-BEAM-004, SCN-HLD-BEAM-006 |
| SEC-HLD-003 | SYS.2 / SWE.2 | Secure boot with hardware root of trust, secured debug lock, CRC/integrity-protected NvM calibration and signed firmware updates with rollback or safe state shall follow UN R156 / ISO 24089 update engineering | R155/R156 CSMS/SUMS compliance and prevention of persistent malicious calibration | QM / High | REQ-BODY-EXT-029, REQ-BODY-EXT-045, REQ-HLD-BEAM-002, REQ-HLD-DIAG-009 | Bootloader signature test, NvM CRC test and debug-port test | SCN-HLD-DIAG-005, SCN-HLD-DIAG-006 |

## Level Chains

### Functional / Algorithmic Chain

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-HLD-010 | End-to-end functional and algorithmic chain record for ECU-BODY-HLD, DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4 | REQ-HLD-BEAM-001..010, REQ-HLD-DIAG-001..010, REQ-BODY-EXT-011..045 | SIL / unit / HIL / vehicle test |
| SYS.1 | SYS1-HLD-001 | BEAM: vehicle low beam, high beam, DRL and front position respond to BCM mode decisions within 300 ms low-beam target (illustrative) and 50 ms high-beam dip (illustrative) | REQ-BODY-EXT-011, REQ-BODY-EXT-013, REQ-BODY-EXT-018, REQ-HLD-BEAM-001, REQ-HLD-BEAM-003 | HIL and vehicle functional test |
| SYS.2 | SYS2-HLD-001 | BEAM: allocate command supervision, mode precedence and hardware limp-home line to ECU-BODY-HLD with 100 ms fail-safe FTTI (illustrative) | REQ-BODY-EXT-023, REQ-BODY-EXT-032, REQ-BODY-EXT-027, REQ-HLD-BEAM-007, REQ-HLD-BEAM-008 | System FTA and HIL fault injection |
| HWE | HWE-HLD-001 | BEAM: MOSFET constant-current buck CH1-CH2, high-side CH3-CH4, optional matrix CH5..CHn, shunt feedback and discrete limp-home enable pins | REQ-HLD-BEAM-001, REQ-HLD-BEAM-005, IF-HLD-BEAM-005, IF-HLD-BEAM-007 | Schematic and bench load test |
| SWE.1 | SWE1-HLD-001 | BEAM: validate E2E/checksum, timeout, NvM CRC and high-beam inhibit; apply precedence, cold/warm ramps and integer voltage compensation | REQ-HLD-BEAM-001..010, IF-HLD-BEAM-001 | SIL and unit test |
| SWE.2 | SWE2-HLD-001 | BEAM: RTE ports IF-HLD-BEAM-001..008, 10/20 ms runnables, CDD priority arbiter and NvM/Dem hookup | IF-HLD-BEAM-001, IF-HLD-BEAM-005, IF-HLD-BEAM-006 | Integration test |
| SWE.3 | SWE3-HLD-001 | BEAM: `HldBeam_MainFunction` ramp/compensation state machine, return codes HLD_OK/HLD_ERR_*, static calibration fallback | REQ-HLD-BEAM-001, REQ-HLD-BEAM-006, REQ-HLD-BEAM-007 | Unit test and design inspection |
| SWE.4 | SWE4-HLD-001 | BEAM: MISRA C:2025 static const tables, bounded loops, saturation before PWM write, E2E/Dem status guards, no malloc | REQ-HLD-BEAM-003, REQ-HLD-BEAM-006, REQ-HLD-BEAM-009 | Static analysis and MC/DC |
| SYS.1 | SYS1-HLD-003 | DIAG: vehicle informs driver of headlamp failure and preserves dipped-beam visibility per UN R149 paragraph 4.13 limp-home concept (Standard) | REQ-BODY-EXT-022, REQ-BODY-EXT-033, REQ-BODY-EXT-034, REQ-BODY-EXT-035 | Vehicle fault-injection and telltale test |
| SYS.2 | SYS2-HLD-002 | DIAG: allocate open/short detection, thermal derating/shutdown, supply monitoring, plausibility and Dem/Dcm reporting with FTTI <= 100 ms (illustrative) | REQ-BODY-EXT-028, REQ-BODY-EXT-032, REQ-BODY-EXT-033, REQ-BODY-EXT-034 | HIL fault injection |
| HWE | HWE-HLD-002 | DIAG: shunt current sense, driver fault flags, board NTC, die temperature and KL30 divider into ADC/DIO with comparators | IF-HLD-DIAG-001, IF-HLD-DIAG-002, IF-HLD-DIAG-003, REQ-BODY-EXT-033 | Bench sensor and fault sweep |
| SWE.1 | SWE1-HLD-002 | DIAG: blanking/debounced open/short detection, static thermal curve, hysteresis/retry, supply gating, plausibility and Dem/UDS/EOL behaviour | REQ-HLD-DIAG-001..010, IF-HLD-DIAG-004 | SIL and Dem integration test |
| SWE.2 | SWE2-HLD-002 | DIAG: fault ISR and ADC feedback to diagnostic runnables; `DeratingCmd` and `ChannelShutdownCmd` to CDD with highest priority | IF-HLD-DIAG-005, IF-HLD-DIAG-006, IF-HLD-DIAG-007 | Integration and latency test |
| SWE.3 | SWE3-HLD-002 | DIAG: `HldDiag_MainFunction` blanking/debounce arrays, static const thermal curve, hysteresis/retry, fault mask and Dem mapping | REQ-HLD-DIAG-001, REQ-HLD-DIAG-002, REQ-HLD-DIAG-004, REQ-HLD-DIAG-006 | Unit test and MC/DC |
| SWE.4 | SWE4-HLD-002 | DIAG: MISRA C:2025 E2E CRC/counter check, dual-inverted enable gate, blanking/debounce bounds, static thermal curve, fault-mask guard and Dem reporting | REQ-HLD-DIAG-001, REQ-HLD-DIAG-002, REQ-HLD-DIAG-004, REQ-BODY-EXT-033 | Static analysis and fault-injection test |

### Safety Chain (ISO 26262)

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-HLD-011 | ISO 26262 safety chain record for ECU-BODY-HLD, Safety Goal -> TSR -> SSR -> module mechanism -> code guard | ASIL A (assumption), FTTI <= 100 ms (illustrative) | REQ-BODY-EXT-022, REQ-BODY-EXT-032, REQ-BODY-EXT-033, REQ-BODY-EXT-035 | HARA / FTA / fault injection |
| SYS.1 | SF-HLD-001 | Safety Goal SG-HLD-01: no unintended loss of dipped beam and no unintended high-beam glare; fault containment and telltale/failure signal support | ASIL A (assumption), body baseline ASIL B (illustrative); FTTI <= 100 ms (illustrative) | REQ-BODY-EXT-013, REQ-BODY-EXT-018, REQ-BODY-EXT-032, REQ-BODY-EXT-035 | HARA, FTA/FMEA, vehicle test |
| SYS.2 | SF-HLD-002 | TSR: E2E/timeout supervision, supply window, current-feedback plausibility, thermal protection and hardware limp-home; hardware-disable gate above QM override | ASIL A (assumption); one 10 ms cycle plus blanking (illustrative) | REQ-BODY-EXT-023, REQ-BODY-EXT-027, REQ-BODY-EXT-032, REQ-BODY-SYS-020 | HIL fault injection, FFI analysis |
| HWE | SF-HLD-006 | Lockstep core in ASIL variants, clock/RAM monitoring, SBC watchdog, driver fault pins, current comparators and discrete limp-home bypass independent of MCU serial control | ASIL A (assumption); ISR <= 20 us (illustrative) | REQ-BODY-EXT-023, REQ-BODY-EXT-032, REQ-BODY-EXT-034 | Bench watchdog and limp-home test |
| SWE.1 | SF-HLD-003 | SSR: validate E2E CRC/counter or LIN checksum and freshness before actuation, debounce open/short and thermal faults, contain faults per channel and report Dem events | ASIL A (assumption); open-load 200 ms (illustrative) | REQ-HLD-BEAM-007, REQ-HLD-DIAG-001, REQ-HLD-DIAG-002, REQ-HLD-DIAG-004 | SIL/unit fault-injection test |
| SWE.2 | SF-HLD-002 | FFI: QM workshop/UDS runnables cannot write safety lamp setpoints; CDD fixed priority safe state > derating > limp-home > BEAM > DRL/position | ASIL A / QM (assumption); override timeout 30 s (illustrative) | REQ-HLD-DIAG-008, REQ-BODY-SYS-021 | MPU/OS audit, HIL override test |
| SWE.3 | SF-HLD-004 | CDD dual-inverted enable gate and priority arbiter, DIAG static const thermal/valid-load curves, per-channel debounce and bounded thermal retry | ASIL A (assumption) | REQ-HLD-BEAM-008, REQ-HLD-DIAG-003, REQ-HLD-DIAG-004 | Unit test, design inspection |
| SWE.4 | SF-HLD-005 | Guarded actuation: E2E CRC/counter delta, dual-inverted enable words, supply window, blanking/debounce, fault-mask disjointness, thermal ceiling and high-beam inhibit checks; else safe state plus Dem | ASIL A (assumption); checked every 10 ms/20 ms cycle (illustrative) | REQ-HLD-BEAM-003, REQ-HLD-BEAM-007, REQ-HLD-DIAG-001, REQ-HLD-DIAG-004 | Static analysis, MC/DC, code review |

### Non-Functional / Interface Chain

| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-HLD-012 | Non-functional and interface chain record for ECU-BODY-HLD, timing -> bus/UDS/Dem -> code guards | IF-HLD-BEAM-001, IF-HLD-DIAG-006, REQ-BODY-EXT-032, REQ-BODY-EXT-044 | Timing analysis / HIL / static analysis |
| SYS.1 | NFR-HLD-001 | Low-beam full current <= 300 ms including soft-start (illustrative), within UN R48 Annex 13 2 s automatic dipped-beam limit (Standard); high-beam extinguish <= 50 ms and fault status <= 200 ms (illustrative) | REQ-BODY-EXT-011, REQ-BODY-EXT-018, REQ-BODY-EXT-022, REQ-BODY-EXT-036 | HIL timing and bench waveform |
| SYS.2 | NFR-HLD-002 | FTTI <= 100 ms fail-safe (illustrative), 100 ms command timeout (illustrative), WCET 2 ms/10 ms, 3 ms/20 ms, 4 ms/20 ms, 5 ms/100 ms, ISR <= 20 us (illustrative) | REQ-BODY-EXT-032, REQ-BODY-SYS-020, REQ-HLD-DIAG-001 | Timing analysis and HIL injection |
| HWE | NFR-HLD-003 | SLEEP quiescent <= 100 uA at 12 V and 23 degC (illustrative); 4-12 ADC and 2-8 DIO channels (illustrative); harness sized for worst-case headlamp peak current | REQ-BODY-EXT-044, REQ-BODY-SYS-005 | Bench quiescent and load measurement |
| SWE.1 | IF-HLD-001 | `IF-BCM-LIGHT-001` requests and `IF-BCM-LIGHT-002` feedback over LIN baseline (ISO 17987) or CAN FD variant (ISO 11898) with E2E/checksum and timeout supervision | IF-BCM-LIGHT-001, IF-BCM-LIGHT-002, REQ-BODY-EXT-027, REQ-BODY-SYS-021 | HIL bus fault injection |
| SWE.2 | IF-HLD-002 | RTE/VFB mapping of `IF-HLD-BEAM-001..008` and `IF-HLD-DIAG-001..008` to CDD and BSW services with 10/20/100 ms tasks | IF-HLD-BEAM-005, IF-HLD-DIAG-006, REQ-HLD-BEAM-010 | Integration test |
| SWE.3 | NFR-HLD-004 | Static buffers only, MPU partition of ASIL-assumed and QM tasks, MC/DC for ASIL-assumed units, UN R10 EMC immunity | REQ-BODY-EXT-026, REQ-BODY-SYS-021, REQ-HLD-DIAG-003 | Static analysis, MC/DC and EMC test |
| SWE.4 | IF-HLD-005 | UDS 0x19/0x22/0x27/0x29/0x2F/0x31/0x2E and Dem status handling with `(void)`-cast status checks, static const DID/RID tables and no dynamic allocation | IF-HLD-DIAG-007, REQ-BODY-EXT-028, REQ-HLD-DIAG-007, REQ-HLD-DIAG-008 | UDS conformance and static analysis |

### Hardware and Domain Chain

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-HLD-013 | Hardware and domain chain record for ECU-BODY-HLD, DOM -> SYS.1 -> SYS.2 -> HWE.1-HWE.3 -> SWE | REQ-BODY-EXT-023, REQ-BODY-EXT-031, REQ-BODY-EXT-034, REQ-BODY-SYS-021 | Regulatory review / bench / HIL |
| DOM | DOM-HLD-001 | UN R48 installation, UN R148 light-signalling, UN R149 road illumination and UN R121 telltales define the regulatory envelope (Standard) | REQ-BODY-EXT-011, REQ-BODY-EXT-018, REQ-BODY-EXT-035, REQ-BODY-EXT-042 | Regulatory review |
| SYS.1 | SYS1-HLD-001 | Vehicle headlamp execution with 300 ms low-beam target (illustrative) inside 2 s UN R48 Annex 13 response | REQ-BODY-EXT-011, REQ-BODY-EXT-013, REQ-BODY-EXT-036 | HIL and vehicle test |
| SYS.2 | SYS2-HLD-001 | ECU allocation with LIN baseline/CAN FD variant, BCM master arbitration, hardware limp-home path and 100 ms fail-safe FTTI (illustrative) | REQ-BODY-EXT-023, REQ-BODY-EXT-031, REQ-BODY-EXT-032, REQ-BODY-SYS-007 | System review and HIL |
| HWE.1 | HWE-HLD-001 | MOSFET constant-current buck CH1-CH2, high-side CH3-CH4, optional matrix manager CH5..CHn, lockstep MCU and transceivers | REQ-HLD-BEAM-001, REQ-HLD-BEAM-005, REQ-BODY-EXT-013 | Schematic and bench load test |
| HWE.2 | HWE-HLD-002 | Shunt current-sense amplifiers, driver fault flags, board NTC, die temperature and KL30 divider into ADC/DIO | IF-HLD-DIAG-001, IF-HLD-DIAG-002, IF-HLD-DIAG-003, REQ-BODY-EXT-033, REQ-BODY-EXT-034 | Bench sensor sweep |
| HWE.3 | HWE-HLD-003 | KL30/SBC/PMIC stage with 9-16 V range (ISO 16750-2:2023 code C, Standard), 6.5 V keep-alive and 18 V cut-off (illustrative), plus discrete limp-home bypass | REQ-BODY-EXT-023, REQ-BODY-EXT-026, REQ-BODY-EXT-032, IF-HLD-BEAM-007 | Bench transient and limp-home test |
| SWE.1 | SWE1-HLD-002 | DIAG software requirements for open/short detection, thermal derating/shutdown, supply gating and plausibility consume HWE.2 feedback | REQ-HLD-DIAG-001, REQ-HLD-DIAG-004, REQ-HLD-DIAG-005 | SIL and unit test |
| SWE.2 | SWE2-HLD-002 | CDD priority arbiter and fault ISR route HWE.3 limp-home and HWE.2 feedback to DIAG/BEAM | IF-HLD-DIAG-006, IF-HLD-BEAM-007, REQ-BODY-SYS-021 | Integration and latency test |
| SWE.3 | SWE3-HLD-002 | `HldDiag_MainFunction` static thermal curve, debounce and hysteresis drive `DeratingCmd` and `ChannelShutdownCmd` | REQ-HLD-DIAG-002, REQ-HLD-DIAG-004, REQ-HLD-DIAG-006 | Unit test and MC/DC |
| SWE.4 | SWE4-HLD-002 | Guarded C writes to PWM/current registers only after E2E, dual-inverted enable, supply, blanking, thermal and fault-mask checks | REQ-HLD-DIAG-001, REQ-HLD-DIAG-002, REQ-BODY-EXT-033 | Static analysis and fault injection |

## Vehicle-to-Stack Context Diagram

`CH-HLD-001` / `CH-HLD-010`: the context view links `DOM-HLD-001..004` and `SYS1-HLD-001..003` through BCM and `ECU-BODY-HLD` to the two SWCs, module runnables and MISRA C:2025 guards. Canonical traces: `REQ-BODY-EXT-011`, `REQ-BODY-EXT-018`, `REQ-BODY-EXT-033`, `REQ-HLD-BEAM-001`, `REQ-HLD-DIAG-001`.

```mermaid
flowchart TD
    DRV["Vehicle driver and environment"] --> BCM["BCM lighting arbitration"]
    DOM["DOM regulations UN R48 R148 R149 R121 and safety goals"] --> BCM
    DOM --> ECU
    BCM -->|"IF-BCM-LIGHT-001 LIN or CAN FD"| ECU["ECU-BODY-HLD headlamp driver"]
    ECU --> HW["HW MOSFET LED channels current sense NTC KL30 LIN CAN FD"]
    HW --> SWC["SWC-HL-BEAM and SWC-HL-DIAG"]
    SWC --> MOD["Module runnables and Headlamp Control CDD"]
    MOD --> CODE["SWE.4 MISRA C guards CRC debounce Dem limp-home"]
    CODE -->|"PWM and current setpoints"| HW
    CODE -->|"status and DTC"| BCM
```

## System Architecture Diagram

`CH-HLD-006` / `CH-HLD-013`: hardware architecture with MOSFET/LED driver channels, shunt current sense, thermal sensing, CAN FD/LIN and the hardware safe-state/limp-home path, traced to `SYS2-HLD-001`, `HWE-HLD-001..003`, `REQ-BODY-EXT-023`, `REQ-BODY-EXT-032`, `REQ-BODY-EXT-034`, `IF-HLD-BEAM-007`.

```mermaid
flowchart LR
    subgraph NET["Network and power"]
        BCM["BCM master"]
        LIN["LIN baseline ISO 17987"]
        CAN["CAN FD variant ISO 11898"]
        SUP["KL30 battery and SBC PMIC"]
    end
    subgraph ECU["ECU-BODY-HLD hardware"]
        MCU["MCU and MPU"]
        CDD["Headlamp Control CDD"]
        CC["Constant-current buck MOSFET CH1 CH2"]
        HS["High-side MOSFET CH3 CH4"]
        MATRIX["Optional LED matrix manager CH5 to CHn"]
        SENSE["Shunt current sense and ADC"]
        TEMP["Board NTC and die temperature"]
        LIMP["Discrete limp-home gate"]
    end
    subgraph LOAD["Headlamp LED channels"]
        LB["Low beam"]
        HB["High beam"]
        DRL["DRL and front position"]
        SEG["Matrix segments"]
    end
    BCM --> LIN --> MCU
    BCM --> CAN --> MCU
    SUP --> MCU
    SUP --> CC
    SUP --> HS
    MCU --> CDD
    CDD --> CC
    CDD --> HS
    CDD --> MATRIX
    CC --> LB
    CC --> HB
    HS --> DRL
    MATRIX --> SEG
    LB --> SENSE
    HB --> SENSE
    DRL --> SENSE
    SENSE --> MCU
    TEMP --> MCU
    BCM -->|"hardware bypass"| LIMP
    SUP -->|"fail-safe bypass"| LIMP
    LIMP -->|"bypass gate"| CC
    LIMP -->|"bypass gate"| HS
    CDD -->|"safe state off"| LIMP
```

## Functional and Algorithmic Flow Diagram

`CH-HLD-002` / `CH-HLD-010`: decision gates for integrity, supply window, cold/warm lamp ramps, thermal derating, open-load/short detection and safe-state branch, traced to `ALG-HLD-001..005`, `SWE3-HLD-001..002`, `REQ-HLD-BEAM-003`, `REQ-HLD-DIAG-001`, `REQ-HLD-DIAG-004`.

```mermaid
flowchart TD
    A["Receive BCM headlamp request"] --> B{"E2E CRC counter or LIN checksum OK"}
    B -->|"no"| SF["Reject request and report Dem comm event"]
    B -->|"yes"| C{"Supply inside 9 to 16 V window"}
    C -->|"no"| FS["Freeze diagnostics and enter safe state"]
    C -->|"yes"| D{"Cold or warm lamp profile"}
    D -->|"cold"| E["100 ms soft-start inrush ramp"]
    D -->|"warm"| F["50 ms phase-continuous re-strike"]
    E --> G{"Thermal derating active"}
    F --> G
    G -->|"yes"| H["Apply static const current ceiling"]
    G -->|"no"| I["Apply nominal current setpoint"]
    H --> J{"Open load or short detected"}
    I --> J
    J -->|"short"| ISO["Isolate channel and set short DTC"]
    J -->|"open"| DEG["Continue remaining lamps and request telltale"]
    J -->|"none"| K{"High beam inhibit clear and pattern valid"}
    K -->|"no"| HB_OFF["High beam off and fallback uniform pattern"]
    K -->|"yes"| OUT["CDD PWM and MOSFET gate output"]
    SF --> FS
    ISO --> FS
    DEG --> OUT
    HB_OFF --> OUT
```

## Interaction Sequence Diagram

`CH-HLD-011`: interaction with low-beam open-load fault injection, Dem/Dcm reporting, BCM failure status and limp-home assertion plus recovery after a fresh valid command. Traced to `SYS2-HLD-002`, `REQ-BODY-EXT-032`, `REQ-BODY-EXT-033`, `REQ-BODY-EXT-035`, `REQ-HLD-BEAM-007`, `REQ-HLD-BEAM-008`, `REQ-HLD-DIAG-001`, `REQ-HLD-DIAG-006`, `SCN-HLD-BEAM-004`, `SCN-HLD-DIAG-001`.

```mermaid
sequenceDiagram
    participant DRV as Driver and Vehicle
    participant BCM as BCM
    participant ECU as ECU and CDD
    participant BEAM as SWC-HL-BEAM
    participant DIAG as SWC-HL-DIAG
    participant DEM as Dem and Dcm
    participant TST as Diagnostic Tester
    DRV->>BCM: Darkness detected and low beam requested
    BCM->>ECU: IF-BCM-LIGHT-001 LIN or CAN FD with E2E
    ECU->>BEAM: RTE read and CRC counter check
    BEAM->>DIAG: Request fault mask and derating ceiling
    DIAG-->>BEAM: Fault mask 0 and derating 100 percent
    BEAM->>ECU: IF-HLD-BEAM-005 cold soft-start setpoints
    ECU->>DRV: Low beam LED ramp to target
    Note over ECU,DIAG: Fault injection: CH1 LED string open circuit
    DIAG->>ECU: IF-HLD-DIAG-006 isolate CH1
    DIAG->>DEM: IF-HLD-DIAG-004 Dem open event with freeze frame
    DIAG-->>BEAM: IF-HLD-DIAG-005 fault mask CH1
    BEAM->>ECU: Continue remaining channels and limp-home status
    ECU-->>BCM: IF-BCM-LIGHT-002 failure status for telltale
    TST->>DEM: UDS 0x19 read DTC and freeze frame
    Note over BCM,ECU: Recovery: repair and fresh valid command
    BCM->>ECU: IF-BCM-LIGHT-001 valid request
    DIAG->>DEM: Heal DTC after fault-free cycles
```

## SWC and Software Architecture Diagram

`CH-HLD-008`: AUTOSAR Classic layers, RTE/VFB, the two SWCs, runnables, CDD and BSW services, traced to `SWE2-HLD-001..002`, `IF-HLD-BEAM-001..008`, `IF-HLD-DIAG-001..008`, `REQ-BODY-SYS-021`.

```mermaid
flowchart TD
    subgraph BSW["AUTOSAR Classic BSW"]
        COM["Com / CanIf / CanTp / LinIf / LinSM"]
        DCM["Dcm"]
        DEM["Dem / FiM"]
        NVM["NvM"]
        WDGM["WdgM / Wdg"]
        IO["IoHwAb / Adc / Pwm / Dio / Spi / Gpt"]
    end
    RTE["AUTOSAR RTE and VFB"]
    subgraph APP["Application SWCs"]
        BEAM["SWC-HL-BEAM ASIL A assumption"]
        DIAG["SWC-HL-DIAG ASIL A and QM"]
    end
    CDD["Headlamp Control CDD priority arbiter"]
    ISR["Hardware fault ISR"]
    COM --> RTE
    RTE --> BEAM
    RTE --> DIAG
    BEAM <-->|"IF-HLD-BEAM-008 and IF-HLD-DIAG-005"| DIAG
    BEAM -->|"IF-HLD-BEAM-005 lamp setpoints"| CDD
    DIAG -->|"IF-HLD-DIAG-006 derating and shutdown"| CDD
    ISR -->|"IF-HLD-DIAG-002 fault flags"| DIAG
    CDD --> IO
    DIAG -->|"IF-HLD-DIAG-004"| DEM
    DIAG <-->|"IF-HLD-DIAG-007"| DCM
    BEAM <-->|"IF-HLD-BEAM-004"| NVM
    WDGM -->|"supervision"| APP
```

## State Flow and State Machine

`CH-HLD-004` / `CH-HLD-005`: operational, degraded and safe states with guards, traced to `REQ-HLD-BEAM-007`, `REQ-HLD-BEAM-008`, `REQ-HLD-BEAM-010`, `REQ-HLD-DIAG-004`, `REQ-HLD-DIAG-005`, `REQ-BODY-EXT-032`.

```mermaid
stateDiagram-v2
    [*] --> OFF
    OFF --> INIT: KL30 applied
    INIT --> SLEEP: no wake request
    INIT --> STANDBY: wake detected
    SLEEP --> STANDBY: LIN CAN or KL15 wake
    STANDBY --> RUN: valid power mode and request
    RUN --> DERATED: temperature above start
    DERATED --> RUN: cool down hysteresis and retry OK
    RUN --> FAIL_SAFE: timeout E2E fault or short
    DERATED --> FAIL_SAFE: thermal shutdown
    FAIL_SAFE --> RUN: fault healed and valid request
    RUN --> LIMP_HOME: hardware limp-home asserted
    FAIL_SAFE --> LIMP_HOME: limp-home asserted
    LIMP_HOME --> STANDBY: limp-home released and no fault
    RUN --> SLEEP: sleep command and fade done
    SLEEP --> OFF: KL30 removed
```

## Module Design and Code-Level Design

**SWE.3 module contract** (`CH-HLD-010`, traced to `SWE3-HLD-001..002`, `ALG-HLD-001..005`, `SF-HLD-004`, `REQ-HLD-BEAM-001`, `REQ-HLD-BEAM-006`, `REQ-HLD-DIAG-001`, `REQ-HLD-DIAG-004`):

| Module / runnable | Task period (illustrative) | RTE / CDD ports | Internal static data | Error handling and return codes | Budget (illustrative) |
|---|---|---|---|---|---|
| `HldBeam_MainFunction` | 20 ms (10 ms ramp in CDD) | In: `IF-HLD-BEAM-001`, `-002`, `-003`, `-004`, `IF-HLD-BEAM-008`; Out: `IF-HLD-BEAM-005`, `-006`, `-007` | Lamp mode state, ramp step, filtered supply, CRC-checked config mirror, dual-inverted limp-home gate | `HLD_OK`, `HLD_ERR_E2E`, `HLD_ERR_CFG`, `HLD_ERR_SUPPLY`, `HLD_ERR_FAULT`, `HLD_ERR_PATTERN`; Dem on timeout/invalid | WCET <= 3 ms, RAM <= 2 KB |
| `HldDiag_MainFunction` | 20 ms | In: `IF-HLD-DIAG-001`, `-002`, `-003`, `-007`, `-008`; Out: `IF-HLD-DIAG-004`, `-005`, `-006` | Per-channel blanking, open/short debounce arrays, static const thermal curve, hysteresis/retry counters, fault mask | `HLD_OK`, `HLD_ERR_OPEN`, `HLD_ERR_SHORT`, `HLD_ERR_THERM`, `HLD_ERR_SUPPLY`, `HLD_ERR_AUTH`; `ChannelShutdownCmd` plus Dem event | WCET <= 4 ms, RAM <= 3 KB |

**SWE.4 code-level pattern (MISRA C:2025 / CERT C, illustrative)** (`CH-HLD-010`, `SWE4-HLD-001..002`, `SF-HLD-005`): static allocation only, bounded loops, explicit initialization, dual-inverted safety enable storage, E2E CRC/counter verification before actuation, blanking/debounce for open-load and short-circuit, static const thermal derating curve, fault-mask guard and `(void)`-cast Dem status consumption. All thresholds and Dem event IDs below are `(illustrative)`.

```c
/* ECU-BODY-HLD SWE.4 illustrative pattern; MISRA C:2025 and CERT C */
#include <stdint.h>
#include <stddef.h>
#include <stdbool.h>

#define HLD_CH_MAX          (8U)
#define HLD_BLANK_CNT       (2U)     /* PWM blanking cycles (illustrative) */
#define HLD_OPEN_DEB_CNT    (10U)    /* 10 x 20 ms = 200 ms (illustrative) */
#define HLD_SHORT_DEB_CNT   (2U)     /* 2 x 20 ms = 40 ms (illustrative) */
#define HLD_OPEN_MA_U16     (40U)    /* open-load threshold mA (illustrative) */
#define HLD_SHORT_MA_U16    (4500U)  /* short threshold mA (illustrative) */
#define HLD_SUPPLY_MIN_MV   (9000U)  /* ISO 16750-2:2023 code C */
#define HLD_SUPPLY_MAX_MV   (16000U)
#define HLD_KEEPALIVE_MV    (6500U)  /* illustrative */
#define HLD_THERM_START_C   (85U)    /* board NTC degC (illustrative) */
#define HLD_THERM_TRIP_C    (115U)   /* board NTC degC (illustrative) */
#define HLD_FLOOR_PCT       (30U)    /* critical low-beam floor (illustrative) */
#define HLD_E2E_CTR_MAX     (15U)
#define HLD_CRC_INIT_U8     (0x5AU)
#define HLD_ENABLE_MAGIC    (0xA55AU)
#define HLD_DISABLE_MAGIC   (0x5AA5U)
#define HLD_DEM_OPEN_U16    (0x0001U)
#define HLD_DEM_SHORT_U16   (0x0002U)
#define HLD_DEM_THERM_U16   (0x0003U)
#define HLD_DEM_COM_U16     (0x0004U)
#define DEM_EVENT_STATUS_FAILED (0x02U)
#define DEM_EVENT_STATUS_PASSED (0x03U)

typedef struct {
    uint16_t u16_TempC;
    uint16_t u16_FactorPct;
} Hld_ThermPointType;

typedef struct {
    uint16_t u16_EnableGate;     /* dual-inverted safety enable word */
    uint16_t u16_EnableGateInv;  /* complement of u16_EnableGate */
    uint16_t u16_ChCmdMask;
    uint16_t u16_FaultMask;
    uint16_t u16_DeratingPct;
    uint16_t u16_SupplyMv;
    uint8_t  u8_OpenDeb[HLD_CH_MAX];
    uint8_t  u8_ShortDeb[HLD_CH_MAX];
    uint8_t  u8_Blank[HLD_CH_MAX];
    uint8_t  u8_E2ECounter;
    bool     b_HighBeamInhibit;
} Hld_ControlType;

static const Hld_ThermPointType s_ThermCurve[4] = {
    { 85U, 100U }, { 95U, 75U }, { 105U, 50U }, { 115U, 30U }
};

static Hld_ControlType s_Hld;

/* BSW / CDD interfaces (illustrative declarations) */
extern void Dem_SetEventStatus(uint16_t u16_EventId, uint8_t u8_Status);
extern void Hld_Cdd_WriteLampSetpoint(uint16_t u16_Mask, uint16_t u16_FactorPct);
extern void Hld_Cdd_EnterSafeState(void);

static void Hld_Init(void)
{
    uint8_t u8_Idx;
    s_Hld.u16_EnableGate = 0U;
    s_Hld.u16_EnableGateInv = HLD_DISABLE_MAGIC;
    s_Hld.u16_ChCmdMask = 0U;
    s_Hld.u16_FaultMask = 0U;
    s_Hld.u16_DeratingPct = 0U;
    s_Hld.u16_SupplyMv = 0U;
    s_Hld.u8_E2ECounter = HLD_E2E_CTR_MAX;
    s_Hld.b_HighBeamInhibit = true;
    for (u8_Idx = 0U; u8_Idx < HLD_CH_MAX; ++u8_Idx)
    {
        s_Hld.u8_OpenDeb[u8_Idx] = 0U;
        s_Hld.u8_ShortDeb[u8_Idx] = 0U;
        s_Hld.u8_Blank[u8_Idx] = HLD_BLANK_CNT;
    }
}

static uint8_t Hld_Crc8(const uint8_t *pu8_Data, uint8_t u8_Len)
{
    uint8_t u8_Idx;
    uint8_t u8_Crc = HLD_CRC_INIT_U8;
    if (pu8_Data != NULL)
    {
        for (u8_Idx = 0U; u8_Idx < u8_Len; ++u8_Idx)
        {
            u8_Crc ^= pu8_Data[u8_Idx];
        }
    }
    return u8_Crc;
}

static bool Hld_E2ECheck(const uint8_t *pu8_Payload, uint8_t u8_Len,
                         uint8_t u8_Counter, uint8_t u8_Crc)
{
    bool b_Ok = false;
    if ((pu8_Payload != NULL) && (u8_Len > 0U) &&
        (u8_Counter <= HLD_E2E_CTR_MAX) &&
        (Hld_Crc8(pu8_Payload, u8_Len) == u8_Crc))
    {
        uint8_t u8_Delta = (uint8_t)((u8_Counter + HLD_E2E_CTR_MAX + 1U -
                                      s_Hld.u8_E2ECounter) & HLD_E2E_CTR_MAX);
        if ((u8_Delta >= 1U) && (u8_Delta <= 3U))
        {
            s_Hld.u8_E2ECounter = u8_Counter;
            b_Ok = true;
        }
    }
    return b_Ok;
}

static uint16_t Hld_ThermalFactor(uint16_t u16_TempC)
{
    uint16_t u16_Factor = HLD_FLOOR_PCT;
    uint8_t u8_Idx;
    for (u8_Idx = 0U; u8_Idx < 4U; ++u8_Idx)
    {
        if (u16_TempC <= s_ThermCurve[u8_Idx].u16_TempC)
        {
            u16_Factor = s_ThermCurve[u8_Idx].u16_FactorPct;
            break;
        }
    }
    return u16_Factor;
}

/* SWE.3 guarded actuation contract called from OsTask_HldFast (illustrative) */
static void Hld_Actuate(const uint8_t *pu8_Payload, uint8_t u8_Len,
                        uint8_t u8_Counter, uint8_t u8_Crc,
                        uint16_t u16_CmdMask, uint16_t u16_ChCurrentMa,
                        uint16_t u16_BoardTempC)
{
    bool b_SupplyOk = ((s_Hld.u16_SupplyMv >= HLD_SUPPLY_MIN_MV) &&
                       (s_Hld.u16_SupplyMv <= HLD_SUPPLY_MAX_MV));
    bool b_EnableOk = ((s_Hld.u16_EnableGate == HLD_ENABLE_MAGIC) &&
                       (s_Hld.u16_EnableGateInv == HLD_DISABLE_MAGIC));
    bool b_NoFault = ((u16_CmdMask & s_Hld.u16_FaultMask) == 0U);
    bool b_NoShort = (u16_ChCurrentMa < HLD_SHORT_MA_U16);
    bool b_NoOpen = ((u16_CmdMask == 0U) || (u16_ChCurrentMa >= HLD_OPEN_MA_U16));

    if (!Hld_E2ECheck(pu8_Payload, u8_Len, u8_Counter, u8_Crc))
    {
        (void)Dem_SetEventStatus(HLD_DEM_COM_U16, DEM_EVENT_STATUS_FAILED);
        Hld_Cdd_EnterSafeState();
    }
    else if (!b_SupplyOk || !b_EnableOk || !b_NoFault || !b_NoShort || !b_NoOpen ||
             s_Hld.b_HighBeamInhibit || (s_Hld.u16_SupplyMv < HLD_KEEPALIVE_MV))
    {
        (void)Dem_SetEventStatus(HLD_DEM_SHORT_U16, DEM_EVENT_STATUS_FAILED);
        Hld_Cdd_EnterSafeState();
    }
    else
    {
        uint16_t u16_Factor = Hld_ThermalFactor(u16_BoardTempC);
        if (u16_Factor < s_Hld.u16_DeratingPct)
        {
            (void)Dem_SetEventStatus(HLD_DEM_THERM_U16, DEM_EVENT_STATUS_FAILED);
        }
        else
        {
            /* Bounded saturation before CDD PWM register write */
            if (u16_Factor > 100U)
            {
                u16_Factor = 100U;
            }
            Hld_Cdd_WriteLampSetpoint(u16_CmdMask, u16_Factor);
        }
        (void)Dem_SetEventStatus(HLD_DEM_OPEN_U16, DEM_EVENT_STATUS_PASSED);
    }
}
```

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| UN R48 Annex 13 automatic dipped-beam response <= 2 s; UN R149 dipped-beam failure signal; UN R121 telltale colours | [UN R48 consolidated text](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25; [UNECE R141-R160](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160), accessed 2026-12-25; [UNECE R121-R140](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140), accessed 2026-12-25 | Verified / Standard; 300 ms and 50 ms targets are (illustrative) |
| 12 V electrical operating range 9-16 V and transient classes | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25 | Standard; 6.5 V / 18 V limits are (illustrative) |
| ASIL A local path under decomposition with SOTIF glare treatment | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25; [ISO 26262-4:2018](https://www.iso.org/standard/68386.html), accessed 2026-12-25; [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), accessed 2026-12-25; [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26 | (assumption); final ASIL requires vehicle HARA |
| LED driver channel classes with PWM, open/short detection, die temperature, failsafe defaults and limp-home | [TI TPS92664-Q1](https://www.ti.com/product/TPS92664-Q1), accessed 2026-12-25; [onsemi NCV7755](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf), accessed 2026-12-25 | Vendor claim; channel map and currents are (illustrative) |
| LED open-load diagnosis needs blanking and LED-specific thresholds | [TI SLVAG33](https://www.ti.com/lit/pdf/SLVAG33), accessed 2026-12-25; [TI TIDA034](https://www.ti.com/lit/an/tida034/tida034.pdf), accessed 2026-12-25 | Vendor claim; debounce and current thresholds are (illustrative) |
| AUTOSAR Classic, E2E, Dem/Dcm, UDS, cybersecurity and update processes | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25; [AUTOSAR SWS E2ELibrary](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_E2ELibrary.pdf), accessed 2026-12-25; [AUTOSAR SWS Dem R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf), accessed 2026-12-25; [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-25; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25; [UN R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), accessed 2026-12-25; [UN R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), accessed 2026-12-25; [ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-25 | Standard |
| ASPICE 4.1 process mapping and MISRA C:2025 code-level rules | [ASPICE 4.1](https://www.automotivespice.com/), accessed 2026-12-26; [MISRA](https://www.misra.org.uk/), accessed 2026-12-26; [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Standard / repository convention |

## References

| Ref | Source | URL | Accessed |
|---|---|---|---|
| 1 | UN Regulation No. 48, installation of lighting and light-signalling devices | <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng> | 2026-12-25 |
| 2 | UNECE addenda Regulations 141-160 (UN R148, R149) | <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160> | 2026-12-25 |
| 3 | UNECE addenda Regulations 121-140 (UN R121) | <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140> | 2026-12-25 |
| 4 | ISO 26262-3:2018, Concept phase | <https://www.iso.org/standard/68385.html> | 2026-12-25 |
| 5 | ISO 26262-4:2018, System level | <https://www.iso.org/standard/68386.html> | 2026-12-25 |
| 6 | ISO 26262-6:2018, Software level | <https://www.iso.org/standard/68388.html> | 2026-12-25 |
| 7 | ISO 21448:2022, SOTIF | <https://www.iso.org/standard/77490.html> | 2026-12-26 |
| 8 | ISO/SAE 21434:2021, Cybersecurity engineering | <https://www.iso.org/standard/70918.html> | 2026-12-25 |
| 9 | ISO 16750-2:2023, Electrical loads | <https://www.iso.org/standard/76119.html> | 2026-12-25 |
| 10 | ISO 14229-1:2026, UDS application layer | <https://www.iso.org/standard/87962.html> | 2026-12-25 |
| 11 | ISO 14229-7:2022, UDSonLIN | <https://www.iso.org/standard/81381.html> | 2026-12-25 |
| 12 | ISO 15765-2, Diagnostic communication over CAN | <https://www.iso.org/standard/66574.html> | 2026-12-25 |
| 13 | ISO 11898-2:2016, CAN high-speed physical layer | <https://www.iso.org/standard/67244.html> | 2026-12-25 |
| 14 | ISO 17987-1:2025, LIN general information | <https://www.iso.org/standard/85125.html> | 2026-12-25 |
| 15 | ISO 24089:2023, Software update engineering | <https://www.iso.org/standard/77796.html> | 2026-12-25 |
| 16 | UN Regulation No. 155, cyber security and CSMS | <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> | 2026-12-25 |
| 17 | UN Regulation No. 156, software update and SUMS | <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> | 2026-12-25 |
| 18 | AUTOSAR Classic Platform | <https://www.autosar.org/standards/classic-platform/> | 2026-12-25 |
| 19 | AUTOSAR SWS E2ELibrary R20-11 | <https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_E2ELibrary.pdf> | 2026-12-25 |
| 20 | AUTOSAR SWS Diagnostic Event Manager R20-11 | <https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf> | 2026-12-25 |
| 21 | TI TPS92664-Q1 LED matrix manager (vendor) | <https://www.ti.com/product/TPS92664-Q1> | 2026-12-25 |
| 22 | onsemi NCV7755 octal high-side driver (vendor) | <https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf> | 2026-12-25 |
| 23 | TI SLVAG33 open-load detection guide (vendor) | <https://www.ti.com/lit/pdf/SLVAG33> | 2026-12-25 |
| 24 | TI TIDA034 open-load detection and limp home (vendor) | <https://www.ti.com/lit/an/tida034/tida034.pdf> | 2026-12-25 |
| 25 | ASPICE 4.1 | <https://www.automotivespice.com/> | 2026-12-26 |
| 26 | MISRA C guidelines | <https://www.misra.org.uk/> | 2026-12-26 |
| 27 | Requirement Decomposition Standard (repository) | [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | 2026-12-26 |
| 28 | ECU-BODY-HLD README (repository) | [README.md](README.md) | 2026-12-26 |
