# Body Failure Modes, FMEA and Degradation Strategy

**Domain:** Body (`book/02-domains/body/`)  
**Scope:** Failure-mode method, illustrative FMEA rating scales, ISO 26262 and ISO 21448 (SOTIF) linkage, degradation taxonomy and fault-handling path for body-domain functions.  
**Companion register:** [fmea-body.md](fmea-body.md) - 27 illustrative failure modes (`FM-BODY-001` to `FM-BODY-027`).  
**Status:** Draft (working baseline, 2026-12-25).  
**Playbook:** `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` (`../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)

This page is the method and navigation layer for body-domain failure analysis. The row-by-row body FMEA register is in [fmea-body.md](fmea-body.md). Function-specific behaviour and fault flows remain owned by the nine function pages under [`../03-functions/`](../03-functions/); requirements are owned by the function pages and the [body requirements catalogue](../04-requirements/requirements-catalogue.md); recurring field problems are owned by the [problem-pattern library](../../../07-problem-patterns/README.md).

> **Evidence note.** Ratings, thresholds and reaction times marked *(illustrative)* are teaching and planning examples, not measured field data. ASIL and fault-class entries in the register are provisional and do not replace a vehicle-level HARA or TARA. Standards are cited by official public pages; no licensed clause text is reproduced.

## 1. Purpose and Scope

This folder answers four questions:

1. **Which failure modes matter for body functions?** A structured register covers lighting, doors and access, windows, mirrors, seats, climate, wipers, networks, power supply and the BCM itself ([fmea-body.md](fmea-body.md)).
2. **How are they rated and prioritised?** An adapted FMEA method with illustrative severity, occurrence and detection scales (sections 2 and 3).
3. **How do failure modes connect to functional safety and SOTIF?** Safe states, fault-tolerant time intervals, ASIL decomposition and sensor-performance limitations (sections 4 and 5).
4. **What should the system do when a fault is detected?** A degradation taxonomy (limp-home lighting, manual fallback, default state, graceful shutdown, fail-safe output inhibit) and the end-to-end fault-handling path (sections 6 and 7).

**In scope**

- The 9 body functions: exterior lighting, interior lighting, door control, window control, mirror control, seat and comfort, climate control, wipers and washers, access and security.
- Cross-cutting body components: BCM, door modules, seat module, lighting drivers, rain/light sensor, latch switches, window/mirror/seat motors, HVAC panel, zone controller and body networks (CAN FD, LIN).
- Fault classes: loss of function, unintended function, stuck output, intermittent fault, degraded performance, false positive/false negative indication, timing fault, network/power fault, security-relevant event and SOTIF performance limitation.

**Out of scope (owned elsewhere)**

- Vehicle-level HARA, safety goals and ASIL assignment (ISO 26262-3; recorded through `REQ-BODY-SYS-024`; see [ISO 26262 roadmap](../../../08-standards/iso-26262-roadmap.md)).
- Threat analysis and risk assessment for cybersecurity (ISO/SAE 21434; `REQ-BODY-SYS-016` to `REQ-BODY-SYS-019`).
- Quantitative hardware reliability analysis (FMEDA, FIT rates, SPFM/LFM per ISO 26262-5). This register is qualitative/system-level and does not produce hardware metrics.
- Requirement and scenario definition. This folder only references existing IDs (for example `REQ-BODY-EXT-011..030`, `REQ-BODY-WIN-001..010`, `REQ-BODY-SEAT-001..010`, `REQ-BODY-CLI-001..010`, `REQ-BODY-WIP-001..010`, and `REQ-BODY-SYS-*`); new IDs are created by the owning pages.

## 2. Failure-Mode Methodology

### 2.1 What counts as a failure mode

A **failure mode** is the manner in which an item or function fails to perform its intended function. This register separates the **fault** (the abnormal condition or cause), the **local effect** (what happens at the component or function boundary) and the **system/vehicle effect** (what the driver or vehicle experiences). The fault -> error -> failure chain and the vocabulary of faults, errors and failures follow ISO 26262-1:2018 ([ISO 26262-1:2018](https://www.iso.org/standard/68383.html), accessed 2026-12-25).

| Failure-mode category | Body-domain example | Register rows |
|---|---|---|
| Loss of function (no output) | Low beam stays dark; wiper does not run; lock actuator does not move | FM-BODY-001, FM-BODY-006, FM-BODY-018 |
| Unintended function (output active when not requested) | High beam stuck on; interior lamp stays on; wiper starts while parked | FM-BODY-002, FM-BODY-005, FM-BODY-020 |
| Stuck output (on/off) or jammed actuator | Stuck window switch; actuator flap jammed; latch switch stuck | FM-BODY-011, FM-BODY-016, FM-BODY-007 |
| Intermittent fault / contact bounce | Latch bounce wakes the network; connector intermittency on LIN | FM-BODY-007, FM-BODY-024 |
| Degraded performance (out of specification) | LED driver threshold mismatch causes false bulb-out; anti-pinch threshold wrong at cold temperature | FM-BODY-003, FM-BODY-010 |
| False positive or false negative indication | Door-ajar warning while closed; rain sensor invalid; alarm false trigger | FM-BODY-008, FM-BODY-019, FM-BODY-021 |
| Timing fault / timeout | HVAC panel communication timeout; signal timeout after network loss | FM-BODY-017, FM-BODY-024 |
| Power / reset fault | Under-voltage reset; BCM crash or watchdog reset; sleep failure | FM-BODY-025, FM-BODY-026, FM-BODY-027 |
| Security-relevant failure | Immobilizer accepts invalid key or rejects valid key; PEPS relay/ghost detection | FM-BODY-022, FM-BODY-023 |
| SOTIF performance limitation (no malfunction) | Automatic light control slow in tunnels; anti-pinch misreads a stiff cold seal | Section 5; related to FM-BODY-010, FM-BODY-019 |

Cybersecurity threats are analysed with a TARA under ISO/SAE 21434:2021 ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25) and UNECE R155 ([UN Regulation No. 155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), accessed 2026-12-25); this register records security-relevant failure modes and fail-secure behaviour, but it does not replace a TARA. SOTIF performance limitations are analysed under ISO 21448:2022 ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-25) and are kept distinct from ISO 26262 malfunction faults.

### 2.2 FMEA approach used in this handbook

The register adapts two public FMEA references to a system/function-level design FMEA for teaching and review:

- **AIAG & VDA FMEA Handbook** - the harmonised automotive industry reference for Design FMEA, Process FMEA and Supplemental FMEA, described by AIAG as incorporating best practices from AIAG and VDA methodologies; AIAG's training material describes execution through a 7-step approach ([AIAG & VDA FMEA Handbook](https://www.aiag.org/training-and-resources/manuals/details/FMEAAV-1), [AIAG 7-step PFMEA course description](https://www.aiag.org/training-and-resources/training-catalog/details/VFUP), accessed 2026-12-25). The handbook is a licensed publication; the exact rating tables and Action Priority (AP) logic must be taken from the licensed edition, not from this page.
- **IEC 60812:2018** - *Failure modes and effects analysis (FMEA and FMECA)* explains how FMEA, including the FMECA variant, is planned, performed, documented and maintained; it identifies failure modes, their local and global effects, their causes, and prioritisation of treatments ([IEC 60812:2018](https://webstore.iec.ch/en/publication/26359), accessed 2026-12-25).

**Steps used to build [fmea-body.md](fmea-body.md):**

1. **Plan and scope** - select the body function, operating modes (parked, ACC/READY, cranking, sleep, OTA) and the requirement block from the owning page.
2. **Structure analysis** - identify the ECU, sensors, actuators, power supply and communication links for the function (for example BCM -> LIN -> wiper motor; BCM -> door module -> latch switch).
3. **Function analysis** - state the intended function and its performance/timing requirement (for example low beam on within the illustrative 300 ms target of `REQ-BODY-EXT-011`; anti-pinch stop/reverse; park position).
4. **Failure analysis** - for each function, list failure modes, causes, local effects and system/vehicle effects.
5. **Risk analysis** - assign illustrative Severity (S), Occurrence (O) and Detection (D) ratings, compute `RPN = S x O x D`, and record the provisional ASIL/fault class from the relevant HARA or TARA context.
6. **Optimisation** - identify the mitigation or safe state, the linked requirement/function page, and the verification method (HIL fault injection, bench test, vehicle test, UDS diagnostic check, analysis).
7. **Documentation and review** - record open questions, re-score after design changes, and feed lessons into problem patterns and requirement updates.

**How to read the register columns**

| Column | Meaning in this register |
|---|---|
| FMEA ID | Stable row identifier `FM-BODY-NNN` (never reused). |
| Function / failure mode / cause | What should happen, how it fails and why. |
| Local effect | Effect at the component or function boundary (for example lamp channel de-energized, motor current high, frame timeout). |
| System/vehicle effect | Customer-visible or vehicle-level consequence (for example reduced visibility, battery drain, pinch risk). |
| Severity, Occurrence, Detection | Illustrative 1-10 ratings defined in section 2.3. |
| RPN | `Severity x Occurrence x Detection` (1-1000), an illustrative ordering index only. |
| ASIL / fault class | Provisional safety/security/SOTIF classification; copied from the relevant concept analysis, not derived from RPN. |
| Mitigation or safe state | The defined response: limp-home, manual fallback, default state, graceful shutdown, output inhibit, DTC, telltale. |
| Linked requirement / function page | Owner of the requirement text and the function fault flow. |
| Verification method | The test or analysis that demonstrates the mitigation (fault injection, timing, diagnostics, compliance test). |

**Prioritisation rule used here (engineering convention).** Do not use an RPN threshold as the only trigger for action: assess Severity first (any row with S = 9 or 10 is reviewed regardless of RPN), then the S x O combination, then RPN to order work inside the same severity band. Public FMEA guidance explicitly warns that RPN thresholds alone distort team behaviour and recommends looking at severity, criticality combinations and detection together; formal programmes should apply the prioritisation method (for example Action Priority where used) of the AIAG & VDA FMEA Handbook edition in force ([Quality-One FMEA](https://quality-one.com/fmea/), accessed 2026-12-25). The RPN bands in section 2.3 are only an illustrative triage aid.

**FMEA is not HARA.** ISO 26262 assigns ASILs from severity, exposure and controllability in the HARA (ISO 26262-3:2018; [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25). FMEA is a safety-analysis technique that can feed the HARA and the safety concept, but an FMEA severity rating of 9 is not the same as HARA severity class S3 and does not by itself assign an ASIL. The ASIL column in the register is therefore labelled provisional and illustrative.

### 2.3 Rating scales (illustrative)

> All scales below are **adapted illustrative engineering scales** for this handbook. They are not the official AIAG & VDA, AIAG 4th edition or IEC 60812 tables; use the licensed handbook tables for a formal FMEA. Every S, O, D and RPN value in [fmea-body.md](fmea-body.md) is an **illustrative engineering estimate**.

**Severity (S) - 1 to 10 (illustrative)**

| Rating | Illustrative meaning | Body-domain example |
|---|---|---|
| 1-2 | No noticeable effect or negligible annoyance. | Ambient lighting colour slightly off; a memory-button backlight flickers. |
| 3-4 | Minor loss of comfort or convenience; no safety effect; customer notices but is not endangered. | One massage mode unavailable; mirror heating inoperative; interior lamp dimming step missing. |
| 5-6 | Loss of a convenience or secondary function; degraded comfort or visibility; no injury expected; driver can compensate. | Interior lamp stuck on; HVAC actuator stuck; auto wipers unavailable while manual wiping works. |
| 7-8 | Loss or impairment of a primary safety-related function; possible injury or regulatory non-compliance; driver warning may not fully compensate. | Low beam failure at night; wiper stall in rain; door lock failure preventing egress; BCM reset while driving. |
| 9 | Potential serious injury or major regulatory violation. | Anti-pinch fails to reverse on an obstruction; seat heater over-temperature; unintended automatic seat/window motion with a person in the path. |
| 10 | Catastrophic outcome (death, fire or loss of control) in the worst credible vehicle context. | Sustained seat-heater over-temperature leading to fire or severe burns in the worst case. |

**Occurrence (O) - 1 to 10 (illustrative)**

| Rating | Illustrative meaning | Body-domain example |
|---|---|---|
| 1-2 | Very low: robust design or redundancy, no known field issue; only under extreme abuse or multiple failures. | Independent hardware thermal cut-off and software limit both failing. |
| 3-4 | Low: plausible at environmental corners, with aged/worn parts or a single fault; isolated reports. | LED driver open circuit over vehicle lifetime; Hall sensor loss after connector corrosion. |
| 5-6 | Moderate: occurs under harsh conditions, specific usage or service history; repeated field reports possible. | Latch contact bounce; wiper stall in snow; NVM loss after abrupt battery disconnect. |
| 7-8 | High: likely during normal life or systematic under common conditions. | A systematic software defect exercised in normal daily use. |
| 9-10 | Very high: near-certain or systematic across the fleet. | A shipped unbounded wake loop or missing safe-state handling on every cycle. |

**Detection (D) - 1 to 10 (illustrative)**

| Rating | Illustrative meaning | Body-domain example |
|---|---|---|
| 1-2 | Very high: automatic diagnostic detects with high coverage before customer impact; safe reaction follows automatically. | Hardware comparator or windowed watchdog with independent output inhibit. |
| 3-4 | High: continuous or periodic monitor with a DTC and plausibility check; driver is informed. | Open-load/short detection, LIN timeout DTC, E2E check, over-current stall detection. |
| 5-6 | Moderate: only indirect or service-time detection; some faults reach the customer first. | Battery-saver timeout catches a stuck interior lamp after minutes. |
| 7-8 | Low: detected mainly by customer complaint or after damage; weak monitoring. | Slow memory corruption only noticed when a preset is recalled. |
| 9-10 | Very low: no detection mechanism; hidden until failure. | Silent LED driver degradation with no current feedback. |

**RPN bands (illustrative triage only)**

| RPN | Illustrative triage band |
|---|---|
| 100-1000 | High review priority - check whether detection, occurrence or severity can be reduced. |
| 50-99 | Medium review priority - confirm mitigation and verification coverage. |
| 1-49 | Low review priority - monitor; still escalate any row with S = 9 or 10. |

## 3. Relationship to ISO 26262

### 3.1 HARA, ASIL and fault class

ISO 26262-3:2018 defines the concept phase including item definition, hazard analysis and risk assessment (HARA), safety goals and the functional safety concept ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25). For body functions, most comfort and convenience items are expected to be QM, while some lighting, wiper, anti-pinch, unintended-motion and thermal functions may carry ASIL A or ASIL B *(illustrative provisional allocations pending the vehicle HARA)*. There is no standard-mandated ASIL per body function; `REQ-BODY-SYS-024` requires the HARA and ASIL allocation, and the [ISO 26262 roadmap](../../../08-standards/iso-26262-roadmap.md) records the repository convention.

| Fault class used in the register | Meaning | Register examples |
|---|---|---|
| QM | No safety goal violation expected; quality processes and good engineering still apply. | Interior light timeout, mirror fold motor, HVAC panel timeout |
| ASIL A (illustrative) | Safety-related function with a lower integrity requirement; provisional until HARA. | Low beam, turn indicator, wiper stall, some BCM/network faults |
| ASIL B (illustrative) | Safety-related function with a higher integrity requirement; provisional until HARA. | Anti-pinch (FM-BODY-010), seat heater over-temperature (FM-BODY-013), seat motor stall/anti-pinch (FM-BODY-014) |
| Security-relevant QM (ISO/SAE 21434) | Failure can enable theft, unauthorized access or immobilization; handled with a TARA and security requirements. | Alarm, immobilizer, PEPS |
| SOTIF performance limitation | Hazard can arise from sensor performance or specification insufficiency without a malfunction. | Rain/light sensor, anti-pinch, occupant detection, PEPS localization |

### 3.2 Safe states

A **safe state** is a state of an item or function, defined for a safety goal, in which risk is acceptable when a fault occurs ([ISO 26262-1:2018](https://www.iso.org/standard/68383.html), accessed 2026-12-25). A safe state is function-specific: the safe state of a window motor (de-energized) is not the safe state of a low-beam circuit (forward lighting maintained or the driver warned). The table below lists the safe-state intent used in this handbook; it is an engineering interpretation and is not a substitute for the function safety concept.

| Function | Example safe state | Typical degradation path | Requirement anchors |
|---|---|---|---|
| Exterior lighting - low beam | Forward lighting maintained through an alternate lamp path or substitute lamp where permitted, or driver explicitly warned; telltale consistent. | Limp-home lighting, then manual fallback. | `REQ-BODY-EXT-011..030`, `REQ-BODY-SYS-027`, `REQ-BODY-SYS-028` |
| Exterior lighting - high beam | High-beam output de-energized and inhibited; low beam remains available. | Output inhibit; telltale and DTC. | `REQ-BODY-EXT-011..030` |
| Exterior lighting - turn indicator | Remaining indicator and hazard functions preserved; failure indicated to the driver; no misleading flash pattern. | Limp-home on remaining lamps; DTC. | `REQ-BODY-EXT-011..030`, `REQ-BODY-SYS-028` |
| Interior lighting | Output off after the battery-saver timeout; no wake storm. | Forced default off; graceful sleep. | `REQ-BODY-INT-001..010`, `REQ-BODY-SYS-005`, `REQ-BODY-SYS-023` |
| Door locks | No unintended lock/unlock; mechanical inside release remains functional; lock state reported. | Default hold state + manual fallback; DTC. | `REQ-BODY-DOOR-001..030`, `REQ-BODY-SYS-027` |
| Windows and sunroof | Motor de-energized, or reverse on anti-pinch; express-up inhibited when position/anti-pinch validity is lost; manual hold-to-close remains where compliant. | Anti-pinch reversal; manual fallback; output inhibit. | `REQ-BODY-WIN-001..010`, `REQ-BODY-SYS-027`, [FMVSS 118](https://www.law.cornell.edu/cfr/text/49/571.118) |
| Mirrors | Motor de-energized; mirror defaults to the unfolded position for rear visibility where safe; manual adjustment remains. | Default state; manual fallback. | `REQ-BODY-MIR-001..010` |
| Seats | All seat motors and heaters de-energized; automatic recall inhibited; manual adjustment allowed with anti-pinch active where safe; thermal latch. | Output inhibit; default state; manual fallback. | `REQ-BODY-SEAT-001..010`, `REQ-BODY-SYS-027` |
| Climate control | Actuator held or driven to a default defrost/floor position where possible; manual defrost control preserved. | Default state; manual fallback. | `REQ-BODY-CLI-001..010` |
| Wipers | Controlled park run or defined safe stop; motor de-energized on stall; manual fallback; BCM does not sleep while away from park. | Graceful park; manual fallback; output inhibit. | `REQ-BODY-WIP-001..010` |
| Alarm | System remains armed and logs the sensor fault; authenticated disarm remains possible; no false trigger. | Fail-safe for security; DTC/event log. | `REQ-BODY-ACC-001..010`, `REQ-BODY-DOOR-011..030` |
| Immobilizer / PEPS | Fail secure: no start authorization or unlock without valid authentication; clear driver indication; authenticated service recovery. | Fail-safe (security); manual key/fob fallback. | `REQ-BODY-ACC-001..010`, `REQ-BODY-SYS-016..019` |
| Networks and BCM | Invalid or missing signals replaced by defined safe defaults; outputs de-energized on reset; no unintended actuation; watchdog recovery. | Default state; graceful shutdown; output inhibit. | `REQ-BODY-SYS-020..027` |

### 3.3 Fault-tolerant time interval (FTTI)

The **fault-tolerant time interval (FTTI)** is the time from the occurrence of a fault to a possible hazardous event if no safety mechanism reacts. Safety mechanisms must detect the fault and complete the reaction into the safe state within the FTTI; the repository's cross-cutting requirement `REQ-BODY-SYS-027` uses an illustrative 100 ms reaction target, and actual budgets must be derived from the body HARA and safety concept (`REQ-BODY-SYS-024`). Public FTTI values are project- and function-specific; treat any number in this handbook that is not sourced as *(illustrative)*.

Two clocks must not be confused:

- **Fault reaction clock** - detection, debounce/qualification and output reaction (for example motor de-energised, heater switched off) must fit inside the FTTI.
- **Diagnostic confirmation clock** - DTC debounce, confirmation threshold, snapshot capture, aging and healing are configured diagnostics (AUTOSAR Dem counter-based or time-based debounce; ISO 14229-1 status byte) and may legitimately take longer than the fault reaction ([AUTOSAR CP SWS Diagnostic Event Manager R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf); [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-25). Do not delay a safety reaction until a DTC is confirmed; conversely, do not set a DTC on a single unqualified sample.

**Design rule:** every safety-relevant fault path needs an execution-time budget from sensor/feedback sampling through reaction to safe state. The budget should be verified by measurement (HIL or bench) and recorded against the requirement, not assumed from task periods.

### 3.4 ASIL decomposition, independence and freedom from interference

ISO 26262-9:2018 covers requirements decomposition with respect to ASIL tailoring, criteria for coexistence of elements, dependent failure analysis and safety analyses including FMEA and FTA ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-25). ASIL decomposition splits a safety requirement into redundant requirements at lower ASILs; the original ASIL remains visible in parentheses (for example `ASIL D -> ASIL B(D) + ASIL B(D)` or `ASIL C(D) + ASIL A(D)` as listed in `REQ-BODY-SYS-025`). The repository rule is that only permitted decomposition schemas are used, independence must be demonstrated, and the hardware metric targets are not lowered by decomposition ([body requirements README](../04-requirements/README.md); `REQ-BODY-SYS-025`).

For body functions:

- **Anti-pinch (illustrative ASIL B):** a plausible architecture is a primary current-ripple/Hall anti-pinch channel and a second independent channel, each at a lower ASIL(B) after decomposition, or an undecomposed single ASIL B channel. Decomposition is only valid with sufficient independence - separate sensing paths, separate plausibility logic, no shared failure that defeats both channels. Shared power supply, shared connector, shared MCU core, shared software library and common calibration data are typical dependent-failure weak points.
- **Seat heater over-temperature (illustrative ASIL B):** the software thermal model and an independent hardware thermal cut-off (thermal fuse/thermostat or independent temperature sensor) are two different mitigations; if ASIL decomposition is claimed, the independence of the sensing and switch-off paths must be argued.
- **Mixed-criticality BCM:** a BCM hosting both QM lighting comfort code and ASIL-rated anti-pinch or lighting safety code needs partitioning, memory/timing protection and freedom-from-interference evidence (`REQ-BODY-SYS-026`; [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) and [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-25; [ISO 26262 roadmap](../../../08-standards/iso-26262-roadmap.md)).
- **ASIL does not replace security:** access and immobilizer functions are fail-secure by security design (ISO/SAE 21434; UNECE R155), even where the safety classification is QM.

## 4. Relationship to ISO 21448 (SOTIF)

ISO 21448:2022 provides a general argument framework and guidance for the safety of the intended functionality (SOTIF): the absence of unreasonable risk due to hazards caused by functional insufficiencies in the specification or performance of E/E elements, including reasonably foreseeable misuse. It is complementary to ISO 26262: ISO 26262 addresses hazards from malfunctioning E/E behaviour, while SOTIF addresses hazards that remain when the system works as specified but its specification or performance is insufficient ([ISO 21448:2022](https://www.iso.org/standard/77490.html); [ISO 26262 roadmap](../../../08-standards/iso-26262-roadmap.md), accessed 2026-12-25).

Body-domain SOTIF relevance is concentrated in sensor-driven or learned functions. The examples below are an engineering analysis for this handbook, not a claim that every listed item must be handled under ISO 21448.

| Body function / sensor | Triggering condition or functional insufficiency | Possible hazardous outcome | Countermeasure / degradation | Related FMEA / pattern |
|---|---|---|---|---|
| Automatic low beam (rain/light sensor) | Dirt, snow, ice or condensation on the sensor; tunnel transitions; low sun or glare; threshold gain drift; slow response | Low beam not switched on, or switched on too late in darkness/tunnel, reducing visibility | Sensor plausibility (cross-check ambient/time/vehicle state), manual switch override and telltale, explicit performance requirement; verify corner cases (`SCN-BODY-EXT-012`; `REQ-BODY-EXT-011..030`) | FM-BODY-001; [exterior lighting](../03-functions/exterior-lighting.md) |
| Rain-sensor auto wiping | Fine rain, spray, dirt film, ice or sensor contamination below detection threshold; false reflections | No automatic wiping in rain (visibility loss) or dry wiping with noise/scratch | LIN supervision and DTC, fallback to manual/fixed intermittent mode with HMI message, plausibility with vehicle speed/light sensor, lens contamination monitoring (`REQ-BODY-WIP-002`, `REQ-BODY-WIP-006`) | FM-BODY-019, FM-BODY-020; [wiper and washer](../03-functions/wiper-and-washer.md); [PP-BODY-005](../../../07-problem-patterns/PP-BODY-005-wiper-lin-stall-unexpected-stop.md) |
| Window anti-pinch (express-up) | Cold-stiff door seal, aged grease, soft cargo or occupant posture; regulator/seal replacement; battery disconnect leaving normalization stale; low voltage | False reversal (window reopens, consumer annoyance) or insufficient reversal force (pinch injury) | Temperature/voltage-compensated thresholds, NVM validity flag, event qualification, disable express-up when normalization is invalid, hold-to-close fallback, compliance test with [FMVSS 118](https://www.law.cornell.edu/cfr/text/49/571.118) rods (`REQ-BODY-WIN-001..010`) | FM-BODY-009, FM-BODY-010; [window control](../03-functions/window-control.md); [PP-BODY-003](../../../07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md) |
| Occupant detection (seat occupancy classification) | Occupant posture, child seat geometry, cushion compression, spilled liquid, sensor drift | Misclassification feeding the restraint controller and belt-reminder logic | Plausibility and self-test, fault status to the restraint controller, defined fallback classification and telltale; validate anthropometry and child-seat corners (`REQ-BODY-SEAT-009`, deep dive `REQ-BODY-SEAT-011..025`) | [seat and comfort](../03-functions/seat-comfort.md); [seat deep dive](../deep-dives/seat-and-comfort.md) |
| PEPS localization / passive entry | Antenna detuning, phone position, low fob battery, multipath; relay/amplification attack (security, not SOTIF alone) | Key not detected (stranding) or wrong zone detected (unintended unlock/start) | Multi-antenna plausibility, distance bounding (for example UWB where fitted), rate limiting, fail-secure default, fob button/manual key fallback, TARA-driven controls (`REQ-BODY-ACC-001..010`, `REQ-BODY-SYS-017`) | FM-BODY-023; [access and security](../03-functions/access-and-security.md) |
| Climate defrost / auto HVAC | Humidity or temperature sensor drift, slow fogging detection, actuator restriction | Windshield fogging reduces visibility; occupants notice late | Default defrost/floor path, manual defrost override, sensor plausibility, visibility-focused requirements (`REQ-BODY-CLI-001..010`) | FM-BODY-016, FM-BODY-017; [climate control](../03-functions/climate-control.md) |

**How SOTIF work differs from FMEA work in this folder:** the FMEA rows capture faults and their mitigations; SOTIF analysis asks whether the intended function is specified and performs well enough across real-world conditions (triggering conditions, performance limitations, unknown/unsafe scenarios, field monitoring). Where a body function depends on perception (light level, rain, obstacle, occupant presence, key location), both analyses are needed and their results should be linked rather than merged.

## 5. Degradation Strategy Taxonomy

Degradation is the deliberate, specified response to a detected fault or unavailable input. Choosing the wrong strategy is itself a failure mode: for example, silently disabling a safety function without telling the driver, or continuing to drive a stalled motor. The taxonomy below is used in the mitigation column of [fmea-body.md](fmea-body.md).

| Strategy | Definition | Typical entry condition | Body examples | Exit / recovery | Requirement anchors |
|---|---|---|---|---|---|
| **Limp-home (degraded operation with alternate path)** | Keep a reduced but useful function by switching to an alternate lamp channel, actuator, speed or mode. | Primary path faulted; alternate path healthy and permitted. | Limp-home lighting: substitute lamp path or reduced lighting with telltale; wiper reduced/manual mode; HVAC default defrost. | Heal after repair plus fault-free cycles; new qualified request. | `REQ-BODY-EXT-011..030`, `REQ-BODY-CLI-001..010`, `REQ-BODY-SYS-027` |
| **Manual fallback** | Withdraw the automatic/sensor-driven function and let the driver control it directly through the normal manual path. | Sensor/automation fault or invalid data; manual path available. | Auto light -> manual light switch; auto wipers -> manual/fixed intermittent; express-up disabled -> hold-to-close with anti-pinch active; auto HVAC -> manual defrost; memory recall inhibited -> manual seat adjust. | Driver selects manual mode; automatic mode re-enabled only after conditions are valid and explicitly requested where required. | `REQ-BODY-EXT-011..030`, `REQ-BODY-WIN-001..010`, `REQ-BODY-WIP-001..010`, `REQ-BODY-CLI-001..010` |
| **Default state** | Drive outputs to a defined fixed state when input is missing/invalid or after reset; never keep an undefined last value. | Signal timeout, invalid frame/E2E failure, startup/reset, NVM/coding invalid. | Motors de-energized; interior lamp forced off after timeout; HVAC default position; locks hold with manual release; wipers off/parked. | Only after valid input and a new request; defaults verified by test. | `REQ-BODY-SYS-007`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-027`, `REQ-BODY-SYS-029` |
| **Graceful shutdown** | Complete critical activity before removing power or entering sleep. | Key-off, sleep request, low-voltage early warning, OTA/programming. | Park the wiper before stopping the LIN schedule; save NVM blocks (save-on-change + `NvM_WriteAll` fallback); send LIN Go-to-Sleep and stop the schedule; transceiver/SBC to low-power. | Bounded, validated wake event restores normal operation; shutdown is bounded in time. | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-005`, `REQ-BODY-SYS-023`; PP-BODY-004, PP-BODY-005, PP-BODY-006 |
| **Fail-safe output inhibit (safe state)** | De-energize or inhibit the actuator and keep it inhibited when continued operation is unsafe or cannot be bounded. | Unintended motion, over-current/over-temperature, invalid safety feedback, anti-pinch path invalid. | Window/seat/mirror motors off; seat heater off and latched; high beam disabled; anti-pinch reversal; locks inhibit unintended transitions while preserving manual release. | Cool-down / fault healed / service action / re-normalization; requires a new request. | `REQ-BODY-SYS-027`, `REQ-BODY-SEAT-007`, `REQ-BODY-WIN-001..010` |
| **Redundancy / fail-operational** | Continue the function through an independent redundant path after a single fault. | Safety goal requires continued operation and a redundant path exists. | Rare in body: dual-channel anti-pinch sensing or redundant lighting supply where the vehicle architecture provides it; generally an availability choice. | Redundant path takes over; fault logged; degraded capability reported. | `REQ-BODY-SYS-025`, `REQ-BODY-SYS-026` (illustrative) |

### 5.1 Limp-home lighting

Lighting is the clearest body example where "switch it off" is not an acceptable safe state. If a low-beam channel fails, the system should preserve forward lighting as far as the architecture and lighting regulations allow and make the degradation visible to the driver:

- Detect the channel fault (open load, short, driver fault) with variant-coded thresholds and debounce; a false bulb-out must not trigger limp-home (see [PP-BODY-002](../../../07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md) and `FM-BODY-003`).
- Candidate responses *(illustrative; confirm against market lighting regulations and homologation)*: drive the remaining healthy low-beam channel, use a legally permitted substitute beam or reduced-output mode, and/or keep position/tail lighting active; display the lamp-out telltale and store a DTC (`REQ-BODY-EXT-011..030`, `REQ-BODY-SYS-028`; [UN R48](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) and [UN R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) are the type-approval references used by the body requirements catalogue, accessed 2026-12-25).
- If a high beam is stuck on, inhibit the high-beam output and keep the low beam available so the driver is not forced to choose between glare and darkness (`FM-BODY-002`).
- Do not use limp-home as a way to hide a real fault: the actual failed channel must still be diagnosable through the DTC and telltale.

### 5.2 Manual fallback

Manual fallback is preferred when the automation adds value but the manual path preserves safety:

- Automatic light control -> driver uses the manual light switch; the automatic mode is marked unavailable until the sensor is valid (`SCN-BODY-EXT-012` recovery).
- Rain-sensor wiping -> fixed intermittent or manual speed mode (`REQ-BODY-WIP-006`); the driver is informed that automatic wiping is unavailable.
- Express-up -> hold-to-close only, with anti-pinch still active while the switch is held; express-up stays disabled until position normalization is valid ([PP-BODY-003](../../../07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md)).
- Automatic seat/heater/memory comfort -> manual adjustment and manual heating level within the thermal limits; automatic recall and easy-entry are inhibited when position or profile validity is lost (`REQ-BODY-SEAT-005`, `REQ-BODY-SEAT-017`).
- A manual fallback must not rely on a component that has failed: for example, a stuck window switch cannot serve as its own fallback; the fault reaction must de-energize the motor after the stuck-switch timeout.

### 5.3 Default state

A default state is a predetermined output/state, verified for safety, used when inputs or stored data are not trustworthy. Defaults are function-specific:

| Function | Default state *(illustrative)* | Reason |
|---|---|---|
| Window, seat, mirror motors | Outputs de-energized, direction commands cleared | Prevent unintended motion after reset or invalid command. |
| Seat heaters | Heater output off, latched until a new request and cool-down | Thermal safety. |
| Low beam / exterior lamps | Keep automatic low beam request active where the vehicle is in darkness; otherwise lamps off; on reset, re-evaluate and re-request after self-test | Avoid sudden darkness; avoid lamps on in daylight. |
| Locks | Hold last confirmed lock state; inhibit automatic relock; mechanical release stays available | Avoid unintended lock-in or unlock. |
| HVAC | Defrost/floor default position where actuator control is lost; manual defrost controls prioritized | Visibility. |
| Wipers | Outputs off only when parked; otherwise complete a bounded park run | Avoid stopping mid-windshield. |
| Sleep / wake | Sleep after confirmed shutdown; reject unqualified wake events | Battery drain prevention. |

### 5.4 Graceful shutdown

Graceful shutdown protects state, mechanics and battery during key-off, sleep, low voltage and OTA:

- **Wiper and washer:** park the wiper using the local Hall sensor before stopping the LIN schedule or entering sleep; the BCM must not go to sleep while the wiper is away from park ([PP-BODY-005](../../../07-problem-patterns/PP-BODY-005-wiper-lin-stall-unexpected-stop.md); `REQ-BODY-WIP-003`).
- **NVM persistence:** save changed seat/mirror positions on change and use `NvM_WriteAll` as a shutdown fallback; size hold-up time for the worst-case write and use a brownout early warning ([PP-BODY-004](../../../07-problem-patterns/PP-BODY-004-seat-memory-loss-undervoltage.md); `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-017`; AUTOSAR NvM behaviour as described in that pattern).
- **Network sleep:** release every network request, send the LIN Go-to-Sleep command, stop the schedule and put transceivers/SBCs into low-power mode; verify with a 72 h quiescent-current test ([PP-BODY-006](../../../07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md); `REQ-BODY-SYS-005`, `REQ-BODY-SYS-023`).
- **Low-voltage warning:** on a falling supply, begin the final write/forced outputs off early rather than waiting for the reset threshold (`REQ-BODY-SYS-007`, `REQ-BODY-SYS-008`; test profiles from [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25).
- **Failure of graceful shutdown:** if the sequence does not complete within the budget, fall back to the hardware/software default state and make sure outputs are de-energized without unintended actuation.

## 6. Fault Handling Path

The end-to-end path from a detected abnormality to a confirmed safe state and recovery is shown below. It applies to software and hardware monitors: analog/current/Hall feedback, lamp current sense, LIN/CAN supervision, E2E checks, driver diagnostics and the watchdog.

```mermaid
flowchart TD
    DET["Fault detection<br/>range check, plausibility, current or Hall feedback, timeout, E2E, watchdog"]
    QUAL{"Debounced and qualified?<br/>fault counter or timer"}
    NOFAULT["No fault reaction<br/>continue monitoring"]
    CLASS["Classify fault<br/>safety, availability, security, SOTIF"]
    DEG["Select and enter degradation<br/>limp-home, manual fallback, default state, graceful shutdown"]
    DTC["Store DTC and freeze frame<br/>AUTOSAR Dem, readable with UDS 0x19"]
    SAFE["Safe state confirmed<br/>outputs in defined state, telltale, reaction within FTTI"]
    HEAL{"Healing criteria met?<br/>valid signal and fault-free cycles"}
    RESTORE["Restore function and age DTC<br/>after configured fault-free cycles"]
    DET --> QUAL
    QUAL -->|"No"| NOFAULT
    NOFAULT --> DET
    QUAL -->|"Yes"| CLASS
    CLASS --> DEG
    DEG --> DTC
    DTC --> SAFE
    SAFE --> HEAL
    HEAL -->|"No"| SAFE
    HEAL -->|"Yes"| RESTORE
    RESTORE --> DET
```

**Reading the path**

1. **Fault detection** - a monitor compares measured or received values with plausibility or range limits (for example motor current, Hall edges, lamp current, LIN frame timing, E2E CRC/counter, supply voltage, watchdog service).
2. **Qualification** - debounce or fault-counting prevents single-sample noise from causing a reaction; calibrate the qualification time against the FTTI (it consumes part of the reaction budget) and against known noise sources such as contact bounce ([PP-BODY-001](../../../07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md)).
3. **Classification** - decide whether the fault is safety-relevant (output must go to safe state within FTTI), availability/battery-drain relevant, security-relevant (fail secure, log tamper event) or a SOTIF performance limitation (restrict function or fall back to manual).
4. **Degradation** - select and enter the strategy from section 5: limp-home, manual fallback, default state, graceful shutdown or fail-safe output inhibit. The reaction must be deterministic and complete within the FTTI for safety-relevant faults (`REQ-BODY-SYS-027`).
5. **DTC and snapshot** - store the diagnostic event with status, occurrence counter, freeze-frame and extended data (for example supply voltage, temperature, last command, position). In Classic AUTOSAR, Dem owns event processing, debounce, event memory, snapshot and healing; Dcm exposes UDS `0x19` ReadDTCInformation and `0x14` ClearDiagnosticInformation ([AUTOSAR CP SWS Dem](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf); [AUTOSAR CP SWS Dcm](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf); [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [platform diagnostics](../../../03-platform/diagnostics/README.md), accessed 2026-12-25).
6. **Safe state confirmed** - verify that outputs are in the defined state and that the driver has the required telltale or message (`REQ-BODY-SYS-028`; [UN R48](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) and [UN R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) context, accessed 2026-12-25); record the reaction time where safety-relevant.
7. **Healing and recovery** - restore function only when the signal is valid for the configured number of operation cycles and the request is re-issued; age the DTC after the configured fault-free cycles (`REQ-BODY-SYS-013`). Safety latches such as seat-heater over-temperature require cool-down and a new user request, not automatic restart.

**Diagnostic strategy by fault class (illustrative)**

| Fault class | Reaction | DTC / UDS | Driver notification | Recovery |
|---|---|---|---|---|
| Safety-critical sensor/actuator fault | Immediate output inhibit or reversal within FTTI (`REQ-BODY-SYS-027`). | Confirmed DTC with snapshot; UDS `0x19`, `0x14`, protected `0x2F/0x31` where applicable. | Telltale/HMI message where defined (`REQ-BODY-SYS-028`). | Service or re-normalization; requires new request; latched where risk of restart. |
| Function-limiting fault | Limp-home or manual fallback. | DTC with freeze frame; healing after fault-free cycles. | Lamp-out/function-unavailable telltale or message. | Self-heal when the signal is valid; otherwise repair. |
| Network fault | Signal timeouts to safe defaults; bus-off recovery (`REQ-BODY-SYS-020`, `REQ-BODY-SYS-022`). | DTC in affected node and U-codes in receivers (for example U0140); communication freeze frame. | Telltale if a safety-related function is degraded. | Retry/recovery strategy; clear codes after repair. |
| Availability / battery-drain fault | Forced off/sleep, wake qualification and rate limiting. | Offender DTC if detectable; wake-reason counters; receivers may log U-codes. | Usually none while parked; HMI message on next wake if configured. | Sleep-current verification; fix debounce/PNC/wake source. |
| Security event | Fail secure; reject unauthenticated command; alarm/tamper log. | Tamper/event log; security DTC where defined; no bypass via diagnostic write without authentication. | Immobilizer/alarm indication where defined. | Authenticated service/key lifecycle procedure (`REQ-BODY-SYS-016..019`). |

## 7. Body FMEA Register, Function Links and Coverage

The detailed table is in [fmea-body.md](fmea-body.md) (`FM-BODY-001` to `FM-BODY-027`). The coverage map below connects every function page, requirement block and failure-mode group.

| Function area | Function page | Requirement ID block | FMEA rows | Problem patterns |
|---|---|---|---|---|
| Exterior lighting | [exterior-lighting.md](../03-functions/exterior-lighting.md) | `REQ-BODY-EXT-011..030` (deep dive `REQ-BODY-EXT-031..045`) | FM-BODY-001 to FM-BODY-004 | [PP-BODY-002](../../../07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md) |
| Interior lighting | [interior-lighting.md](../03-functions/interior-lighting.md) | `REQ-BODY-INT-001..010` | FM-BODY-005 (cross-cutting drain: FM-BODY-026) | [PP-BODY-006](../../../07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md) |
| Door control | [door-control.md](../03-functions/door-control.md) | `REQ-BODY-DOOR-001..010` | FM-BODY-006 to FM-BODY-008 | [PP-BODY-001](../../../07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md) |
| Access and security | [access-and-security.md](../03-functions/access-and-security.md) | `REQ-BODY-DOOR-011..030` (including `REQ-BODY-DOOR-014` walk-away locking), `REQ-BODY-ACC-001..010` | FM-BODY-021 to FM-BODY-023 | [PP-BODY-001](../../../07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md) |
| Window control | [window-control.md](../03-functions/window-control.md) | `REQ-BODY-WIN-001..010` | FM-BODY-009 to FM-BODY-011 | [PP-BODY-003](../../../07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md) |
| Mirror control | [mirror-control.md](../03-functions/mirror-control.md) | `REQ-BODY-MIR-001..010` | FM-BODY-012 | - |
| Seat and comfort | [seat-comfort.md](../03-functions/seat-comfort.md) | `REQ-BODY-SEAT-001..010` (deep dive `REQ-BODY-SEAT-011..025`) | FM-BODY-013 to FM-BODY-015 | [PP-BODY-004](../../../07-problem-patterns/PP-BODY-004-seat-memory-loss-undervoltage.md) |
| Climate control | [climate-control.md](../03-functions/climate-control.md) | `REQ-BODY-CLI-001..010` | FM-BODY-016, FM-BODY-017 | - |
| Wipers and washers | [wiper-and-washer.md](../03-functions/wiper-and-washer.md) | `REQ-BODY-WIP-001..010` | FM-BODY-018 to FM-BODY-020 | [PP-BODY-005](../../../07-problem-patterns/PP-BODY-005-wiper-lin-stall-unexpected-stop.md) |
| Cross-cutting: power, networks, BCM | [requirements catalogue](../04-requirements/requirements-catalogue.md) | `REQ-BODY-SYS-001..030` (notably `SYS-005` to `SYS-008`, `SYS-020` to `SYS-027`, `SYS-029`) | FM-BODY-024 to FM-BODY-027 | PP-BODY-001, PP-BODY-005, PP-BODY-006 |

**Coverage summary (illustrative ratings).** 27 failure modes are recorded across the 9 body functions and 4 cross-cutting rows. Using the illustrative ratings: highest-severity rows are FM-BODY-010 (anti-pinch sensor failure, S = 9) and FM-BODY-013 (seat heater over-temperature, S = 9); highest RPN rows are FM-BODY-001 (low beam failure, RPN 128), FM-BODY-015 (seat memory corruption, RPN 120), FM-BODY-018 (wiper stall, RPN 120), FM-BODY-006 (door lock actuator, RPN 112), and FM-BODY-005 and FM-BODY-026 (RPN 100 each). The ordering difference is intentional: severity-led review puts FM-BODY-010 and FM-BODY-013 first even though their RPNs are lower than FM-BODY-001's. Re-score every row when vehicle-specific HARA, supplier failure-rate data or field data become available.

## 8. Problem Pattern Cross-Links

The [problem-pattern library](../../../07-problem-patterns/README.md) captures diagnosed field problems with symptoms, root cause, detection, solution, verification and prevention. Each pattern is a worked failure mode that should feed the FMEA and requirements; the table maps the six body patterns to this register and the function pages.

| Pattern | Title (link) | Related FMEA rows | FMEA / design lesson |
|---|---|---|---|
| PP-BODY-001 | [Door module wakes repeatedly](../../../07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md) | FM-BODY-007, FM-BODY-008, FM-BODY-021, FM-BODY-026 | Every wake-capable input needs bounce characterisation, qualification and a plausibility check; debounce must be derived from switch data, not copied from an older platform. |
| PP-BODY-002 | [Exterior LED lamp open-load false DTC](../../../07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md) | FM-BODY-001, FM-BODY-003, FM-BODY-004 | Detection thresholds belong to the lamp variant; a false DTC can trigger unnecessary limp-home or hide a real open circuit; cold diagnosis must not make LEDs glow. |
| PP-BODY-003 | [Window anti-pinch false reversal](../../../07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md) | FM-BODY-009, FM-BODY-010 | A safety function can fail in both directions (no reversal and false reversal); normalization validity, temperature/voltage compensation and compliance testing are mandatory. |
| PP-BODY-004 | [Seat memory position loss after undervoltage or battery disconnect](../../../07-problem-patterns/PP-BODY-004-seat-memory-loss-undervoltage.md) | FM-BODY-015, FM-BODY-025, FM-BODY-027 | NVM persistence is a failure mode; save-on-change plus shutdown fallback, CRC/redundancy and brownout early warning are mitigations; test power cuts during writes. |
| PP-BODY-005 | [Wiper LIN stall or unexpected stop](../../../07-problem-patterns/PP-BODY-005-wiper-lin-stall-unexpected-stop.md) | FM-BODY-018, FM-BODY-019, FM-BODY-024 | A smart actuator must fail safe on bus loss (park using local feedback), and the BCM must not sleep while the wiper is away from park. |
| PP-BODY-006 | [Quiescent current drain from LIN node not sleeping](../../../07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md) | FM-BODY-005, FM-BODY-024, FM-BODY-026 | Network management, PNC mapping, wake pins and low-power modes are recurring failure sources; verify with 72 h sleep-current tests and bus traces. |

**How to add a new pattern safely:** give it the next free `PP-BODY-NNN` ID in the pattern library, then add or update the corresponding FMEA row (new `FM-BODY-NNN` ID, never renumbered) and the linked function page requirement or scenario. Do not duplicate the pattern text here; link to it and record only the FMEA-relevant lesson.

## 9. Open Questions and Research Gaps

- **Vehicle-level ASIL allocation:** body functions are provisionally QM or ASIL A/B (anti-pinch and some lighting/thermal functions may carry ASIL A/B). Public OEM HARA and safety concepts are scarce; real allocations, decomposition choices and safety-case evidence need supplier/OEM data under NDA.
- **FTTI and reaction budgets for body functions:** public sources give little numeric data for body FTTIs. The 100 ms reaction target in `REQ-BODY-SYS-027` and the 300 ms low-beam target in `REQ-BODY-EXT-011` are illustrative. Method needed: derive FTTI from HARA, allocate detection/qualification/reaction sub-budgets, and measure worst-case execution time.
- **Rating calibration:** S/O/D values are engineering estimates with no public field failure-rate basis for most body actuators/sensors. Supplier FIT/DPPM, warranty and field-return data are needed, and FMEA ratings are not interchangeable with ISO 26262 hardware metrics (SPFM/LFM/FMEDA).
- **SOTIF acceptance for body functions:** ISO 21448 gives a framework, not a quantitative acceptance threshold. How much validation is sufficient for automatic lights, rain sensing, anti-pinch, occupant detection and PEPS localization in body applications remains open.
- **Anti-pinch regulation across markets:** FMVSS No. 118 specifies US requirements (stop/reverse before specified force/position); other markets (for example UNECE R21 and regional variants) may differ in test rods, force limits and exemptions. Confirm the applicable matrix with homologation before changing thresholds.
- **Limp-home lighting legality:** whether a dimmed high beam, remaining low-beam channel or other substitute lighting is permitted as a low-beam failure fallback differs by market and vehicle type (UN R48, UN R121, FMVSS 108 and local rules). The options in section 5.1 are illustrative until homologated.
- **DTC, debounce and healing policy:** which body faults deserve a DTC versus only an internal event log, how many cycles to confirm/age/heal, and which freeze-frame signals are required are OEM-specific; service information availability and false-DTC rates (PP-BODY-002) need field data.
- **Zonal and centralised architectures:** moving body functions into zone controllers or an HPC changes failure containment (shared ECU, shared power, shared network), freedom from interference and availability. Architecture-specific FMEAs (with FFI and DFA evidence) are needed beyond the domain-level register.
- **Security-safety interaction:** for immobilizer, PEPS, alarm and remote commands, how FMEA outputs and TARA outputs combine (ISO 26262 and ISO/SAE 21434) and how fail-secure behaviour trades off against driver stranding needs more worked examples.
- **OTA and configuration corruption:** failure modes of software update and variant coding (UNECE R156, ISO 24089, `REQ-BODY-SYS-030`) for body ECUs need their own FMEA rows with rollback and power-loss test evidence.
- **Field monitoring feedback loop:** how body-domain field data (wake counters, DTC occurrence, warranty returns, sleep-current complaints) is collected and fed back into SOTIF monitoring, FMEA re-scoring and problem patterns is not yet defined.

## Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| AIAG & VDA FMEA Handbook harmonises AIAG and VDA FMEA practice and is executed with a 7-step approach; IEC 60812:2018 describes planning, performance, documentation and maintenance of FMEA/FMECA. | [AIAG & VDA FMEA Handbook](https://www.aiag.org/training-and-resources/manuals/details/FMEAAV-1); [AIAG 7-step PFMEA course](https://www.aiag.org/training-and-resources/training-catalog/details/VFUP); [IEC 60812:2018](https://webstore.iec.ch/en/publication/26359) | accessed 2026-12-25. The official rating and AP tables are licensed and are not reproduced; our scales and table are adapted and illustrative. |
| RPN = S x O x D is a traditional ordering index; action decisions should evaluate severity, occurrence and detection jointly rather than relying on an RPN threshold alone. | [Quality-One FMEA](https://quality-one.com/fmea/) | accessed 2026-12-25. Our severity-first rule is an engineering convention, not a normative requirement. |
| ISO 26262-1/3/9 define safe state, HARA/ASIL and ASIL decomposition; ASILs are assigned from HARA, not from FMEA ratings. | [ISO 26262-1:2018](https://www.iso.org/standard/68383.html); [ISO 26262-3:2018](https://www.iso.org/standard/68385.html); [ISO 26262-9:2018](https://www.iso.org/standard/68391.html); [ISO 26262 roadmap](../../../08-standards/iso-26262-roadmap.md) | accessed 2026-12-25. All ASIL entries in the register are provisional and illustrative until a vehicle HARA exists (`REQ-BODY-SYS-024`). |
| ISO 26262-9 covers ASIL decomposition, dependent failure analysis and safety analyses (for example FMEA, FTA), and ISO 26262-5 covers hardware random-failure evaluation. | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html); [ISO 26262-5:2018](https://www.iso.org/standard/68387.html); [ISO 26262 roadmap](../../../08-standards/iso-26262-roadmap.md) | accessed 2026-12-25. No FMEDA, FIT or hardware metric calculation is performed in this folder. |
| ISO 21448:2022 addresses SOTIF hazards from functional insufficiencies and reasonably foreseeable misuse and is complementary to ISO 26262 malfunction faults. | [ISO 21448:2022](https://www.iso.org/standard/77490.html); [ISO 26262 roadmap](../../../08-standards/iso-26262-roadmap.md) | accessed 2026-12-25. The body SOTIF table is an engineering analysis, not a claim that every listed function requires a standalone SOTIF argument. |
| FMVSS No. 118 requires power-operated windows to stop and reverse before specified force/reopening limits in the US test procedure. | [49 CFR 571.118](https://www.law.cornell.edu/cfr/text/49/571.118); [Federal Register 2009](https://www.federalregister.gov/documents/2009/09/01/E9-21042/federal-motor-vehicle-safety-standards-power-operated-window-partition-and-roof-panel-systems) | accessed 2026-12-25. Other markets may differ; confirm the regulatory matrix with homologation. |
| Classic AUTOSAR Dem handles event debounce, event memory, snapshots and aging/healing; UDS `0x19`/`0x14` read and clear DTCs; fault reaction should not wait for DTC confirmation. | [AUTOSAR CP SWS Dem R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf); [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [DTC and AUTOSAR DEM/DCM](../../../03-platform/diagnostics/dtc-and-dem.md) | accessed 2026-12-25. Exact debounce, confirmation and healing configuration is OEM- and event-specific. |
| Supply-voltage, reset and quiescent-current tests should use defined profiles (for example ISO 16750-2:2023 for 12 V systems with 9-16 V code C range and reset/interruption profiles). | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html); [body requirements catalogue](../04-requirements/requirements-catalogue.md) (`REQ-BODY-SYS-006..008`) | accessed 2026-12-25. Test values in this page that are not sourced are illustrative. |

## References

1. AIAG. [AIAG & VDA FMEA Handbook](https://www.aiag.org/training-and-resources/manuals/details/FMEAAV-1). Accessed 2026-12-25.
2. AIAG. [Quality Core Tools - FMEA](https://www.aiag.org/expertise-areas/quality/quality-core-tools). Accessed 2026-12-25.
3. AIAG. [AIAG & VDA Process FMEA: Understanding and Implementing with Control Plans](https://www.aiag.org/training-and-resources/training-catalog/details/VFUP) (7-step PFMEA approach). Accessed 2026-12-25.
4. Quality-One. [FMEA - Failure Mode and Effects Analysis](https://quality-one.com/fmea/). Accessed 2026-12-25.
5. IEC. [IEC 60812:2018 Failure modes and effects analysis (FMEA and FMECA)](https://webstore.iec.ch/en/publication/26359). Accessed 2026-12-25.
6. ISO. [ISO 26262-1:2018 Road vehicles - Functional safety - Part 1: Vocabulary](https://www.iso.org/standard/68383.html). Accessed 2026-12-25.
7. ISO. [ISO 26262-3:2018 Road vehicles - Functional safety - Part 3: Concept phase](https://www.iso.org/standard/68385.html). Accessed 2026-12-25.
8. ISO. [ISO 26262-5:2018 Road vehicles - Functional safety - Part 5: Product development at the hardware level](https://www.iso.org/standard/68387.html). Accessed 2026-12-25.
9. ISO. [ISO 26262-6:2018 Road vehicles - Functional safety - Part 6: Product development at the software level](https://www.iso.org/standard/68388.html). Accessed 2026-12-25.
10. ISO. [ISO 26262-9:2018 Road vehicles - Functional safety - Part 9: ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html). Accessed 2026-12-25.
11. ISO. [ISO 26262 series package](https://www.iso.org/publication/PUB200262.html). Accessed 2026-12-25.
12. ISO. [ISO 21448:2022 Road vehicles - Safety of the intended functionality](https://www.iso.org/standard/77490.html). Accessed 2026-12-25.
13. ISO/SAE. [ISO/SAE 21434:2021 Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html). Accessed 2026-12-25.
14. ISO. [ISO 14229-1:2026 Road vehicles - Unified diagnostic services (UDS) - Part 1: Application layer](https://www.iso.org/standard/87962.html). Accessed 2026-12-25.
15. ISO. [ISO 16750-2:2023 Road vehicles - Environmental conditions and testing for electrical and electronic equipment - Part 2: Electrical loads](https://www.iso.org/standard/76119.html). Accessed 2026-12-25.
16. AUTOSAR. [Specification of Diagnostic Event Manager (Dem), R25-11, Classic Platform](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf). Accessed 2026-12-25.
17. AUTOSAR. [Specification of Diagnostic Communication Manager (Dcm), R25-11, Classic Platform](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf). Accessed 2026-12-25.
18. AUTOSAR. [Specification of ECU State Manager (EcuM), R4.3.1, Classic Platform](https://www.autosar.org/fileadmin/standards/R4.3.1/CP/AUTOSAR_SWS_ECUStateManagerFixed.pdf). Accessed 2026-12-25.
19. AUTOSAR. [Specification of CAN Network Management (CanNm), R20-11, Classic Platform](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_CANNetworkManagement.pdf). Accessed 2026-12-25.
20. UNECE. [UN Regulation No. 121, Revision 2, Amendment 5 - Identification of controls, tell-tales and indicators](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf). Accessed 2026-12-25.
21. UNECE. [UN Regulation No. 48 (EUR-Lex 2026/2595) - Installation of lighting and light-signalling devices](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng). Accessed 2026-12-25.
22. United States Code of Federal Regulations. [49 CFR 571.118 - Standard No. 118; Power-operated window, partition, and roof panel systems (FMVSS No. 118)](https://www.law.cornell.edu/cfr/text/49/571.118). Accessed 2026-12-25.
23. LIN Consortium. [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf). Accessed 2026-12-25.
24. AutoEngResearch. [ISO 26262:2018 Roadmap](../../../08-standards/iso-26262-roadmap.md); [Communication and diagnostic standards](../../../08-standards/communication-and-diagnostic-standards.md); [DTC and AUTOSAR DEM/DCM](../../../03-platform/diagnostics/dtc-and-dem.md); [Body requirements catalogue](../04-requirements/requirements-catalogue.md); [Problem pattern library](../../../07-problem-patterns/README.md). Accessed 2026-12-25.
