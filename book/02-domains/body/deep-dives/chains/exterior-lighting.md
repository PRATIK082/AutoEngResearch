# Level Chain - Exterior Lighting Advanced Behaviour (Body / Deep Dive)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA and project-specific architecture)  
**Chain document ID:** CH-BODY-EXTDD-001  
**Owner:** Body domain / BCM and exterior lamp driver ECUs  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `REQ-BODY-EXT-031..045`, `SCN-BODY-EXT-021..030`, `StR-BODY-EXT-001..005`, `SWC-BCM-LIGHT`, `SWC-LIGHT-BEAM`, `SWC-LIGHT-TURN`, `SWC-LIGHT-WELCOME`, `SWC-LIGHT-DIAG`, `IF-BCM-LIGHT-001/002/004`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1, ISO 26262:2018, ISO/SAE 21434, MISRA C:2025)  
**Chain records:** CH-BODY-EXTDD-001 (domain/functional), CH-BODY-EXTDD-002 (safety), CH-BODY-EXTDD-003 (non-functional/interface), CH-BODY-EXTDD-004 (hardware/domain), CH-BODY-EXTDD-005..011 (design views)

## 1. Feature scope and assumptions

This chain refines the advanced exterior lighting behaviour defined in the [exterior lighting deep dive](../exterior-lighting.md) (`REQ-BODY-EXT-031..045`, `SCN-BODY-EXT-021..030`) and builds on the [exterior lighting function page](../../03-functions/exterior-lighting.md) (`REQ-BODY-EXT-011..030`). It covers matrix/ADB beam shutoff and cornering light, welcome/goodbye courtesy sequences, hazard and turn synchronisation including emergency stop signal (ESS), LED thermal derating, open-load and short diagnostics, regulated tell-tales, lamp-node auto-addressing, and limp-home under communication or supply loss. Installed regulatory scope is UNECE R48 (installation), R148 (light-signalling devices), R149 (road illumination devices), R121 (tell-tale identification) and R150 (retro-reflective devices, out of scope for active lamp control). ASIL allocations follow the canonical deep dive: `REQ-BODY-EXT-032` ASIL A and `REQ-BODY-EXT-035` ASIL B, with further ASIL B safety-chain assumptions pending the ISO 26262-3 HARA. All numeric thresholds, FTTI, WCET, DTC numbers and pin assignments not traced to a cited standard or datasheet are marked `(illustrative)` or `(assumption)`. Non-goals are headlamp optical/photometric type-approval design, interior lighting and ADS perception algorithm design.

## Domain Requirements (DOM)

Chain record CH-BODY-EXTDD-001. Table columns: `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`.

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-EXTDD-001 | DOM | The vehicle installation shall comply with UNECE R48 for lighting installation, R148 for light-signalling devices, R149 for road illumination devices and ADB, and R121 for tell-tale colours and identification; R150 retro-reflective devices are a separate device family with no active control derived here. | Regulatory type-approval boundary for advanced exterior lighting. | QM / High | REQ-BODY-EXT-041; REQ-BODY-EXT-042; StR-BODY-EXT-002 | Type-approval and regulation clause review | SCN-BODY-EXT-030 |
| DOM-EXTDD-002 | DOM | The vehicle shall provide camera object data, rain/light sensor (RLS) ambient illuminance and rain state, steering angle, wheel speed, brake demand and emergency braking logic to the body lighting coordinator, and the instrument cluster shall render the requested regulated tell-tales. | Matrix ADB, cornering light, auto light control and ESS depend on cross-domain inputs. | QM / High | REQ-BODY-EXT-043; REQ-BODY-EXT-037; StR-BODY-EXT-001 | Interface review / HIL | SCN-BODY-EXT-022 |
| DOM-EXTDD-003 | DOM | OEM courtesy policy shall permit welcome and goodbye lighting for a calibrated duration of up to 30 s (illustrative), non-flashing exterior courtesy lamps, and an answer-back optical signal of no more than 3 s, with battery protection overriding courtesy timing. | Night-time approach visibility balanced against 12 V battery drain and UN R48 courtesy rules. | QM / Medium | REQ-BODY-EXT-039; REQ-BODY-EXT-040; StR-BODY-EXT-002 | Vehicle test and quiescent-current measurement | SCN-BODY-EXT-029 |
| DOM-EXTDD-004 | DOM | Market variant configuration shall enable ADB only where UN R149 AFS/ADB provisions and national approvals apply, and shall parameterise cornering light and right-hand/left-hand traffic beam cut-off before production lock. | Avoids non-compliant beam patterns in export variants. | QM / Medium | REQ-BODY-EXT-043; REQ-BODY-EXT-032 | Variant audit / HIL | SCN-BODY-EXT-022, SCN-BODY-EXT-026 |

## Functional and Algorithmic Requirements (FR / ALG)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-EXTDD-001 | SWE.1 / SWE.3 | Where matrix LED or AFS is fitted, the headlamp controller shall derive zone shutoff masks from camera object relative position, vehicle speed, steering angle and ambient light within UN R48 6.22 and UN R149, shall steer cornering light within the regulated angle envelope, and shall switch off adaptive main beam and fall back to basic passing beam (Class C) when camera or AFS control data is missing or implausible. | Prevents glare to oncoming and leading road users and maintains a compliant basic beam. | QM / High | REQ-BODY-EXT-043; REQ-BODY-EXT-035 | HIL camera object injection / headlamp bench test | SCN-BODY-EXT-022, SCN-BODY-EXT-023 |
| ALG-EXTDD-002 | SWE.1 / SWE.3 | With the light switch in AUTO and valid RLS data, the controller shall qualify transitions with a 3-of-5 samples at 100 ms debounce (illustrative), switch dipped beam ON within 2 s below 1,000 lx, reject shadows shorter than 300 ms (illustrative), keep dipped beam ON in the 1,000 lx to 7,000 lx discretion band and switch OFF above 7,000 lx after an exit delay of 15 s to 60 s (illustrative, within the 5 s to 300 s legal window). | Meets UN R48 Annex 13 response bounds while preventing tunnel and overpass flicker. | QM / High | REQ-BODY-EXT-036; REQ-BODY-EXT-038; StR-BODY-EXT-001 | HIL programmable light source / vehicle tunnel test | SCN-BODY-EXT-021 |
| ALG-EXTDD-003 | SWE.1 / SWE.3 | If RLS data is missing, out of range, stuck or implausible for more than 1 s (illustrative), automatic light control shall be deactivated, dipped beam shall default ON when the switch is in AUTO, an automatic-lighting fault indication and DTC shall be set, and automatic operation shall resume only after 3 s (illustrative) of valid sensor data; camera loss shall inhibit ADB immediately. | Fail-to-ON preserves night visibility and camera loss must not glare. | QM / High | REQ-BODY-EXT-037; REQ-BODY-EXT-043 | HIL fault injection and sensor bench test | SCN-BODY-EXT-022, SCN-BODY-EXT-027 |
| ALG-EXTDD-004 | SWE.3 | On authenticated unlock or approach with propulsion OFF, welcome lighting shall fade smoothly without flashing for up to 30 s (illustrative); after propulsion OFF and lock, goodbye lighting shall be held for up to 30 s (illustrative) with any answer-back limited to 3 s; either sequence shall cancel on propulsion start, lock request, speed above 5 km/h (illustrative), low-battery inhibit or timeout. | UN R48 6.24.9 and 6.27.9.4 courtesy constraints plus battery protection. | QM / Medium | REQ-BODY-EXT-039; REQ-BODY-EXT-040 | HIL / vehicle test | SCN-BODY-EXT-029 |
| ALG-EXTDD-005 | SWE.1 / SWE.3 | Hazard warning shall flash all direction indicators at 90 +/- 30 flashes per minute with first light within 1 s and first extinction within 1.5 s, including with propulsion OFF; turn and hazard requests shall be mutually arbitrated on a single flash phase generator; ESS shall activate only above 50 km/h with the emergency braking logic signal present and shall deactivate when that signal ends or hazard is activated. | UN R48 6.5.9, 6.6.9 and 6.23.7.3 synchronisation and mutual exclusion rules. | QM / High | REQ-BODY-EXT-041; REQ-BODY-EXT-042 | HIL and test-track braking test | SCN-BODY-EXT-030, SCN-BODY-EXT-026 |
| ALG-EXTDD-006 | SWE.3 | Each LED channel shall be monitored for open-load, short-to-ground, short-to-battery and overcurrent within 200 ms (illustrative) of being commanded ON, isolated without disturbing unaffected channels, and reported with channel ID and freeze frame; drive current shall be reduced at thermal warning and the output switched OFF at thermal shutdown, with automatic recovery after hysteresis. | Preserves partial lighting, prevents harness damage and limits thermal aging. | QM / High | REQ-BODY-EXT-033; REQ-BODY-EXT-034; REQ-BODY-EXT-035 | Bench fault injection and thermal chamber test | SCN-BODY-EXT-023, SCN-BODY-EXT-027 |

## Non-Functional Requirements (NFR)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-EXTDD-001 | SYS.1 | The ADB shutoff path shall react from validated camera object detection to LED zone-mask update within 100 ms (illustrative), and any lamp ECU shall enter its defined fail-safe light state within 100 ms (illustrative) after loss of LIN/CAN FD communication or supply undervoltage. | Bounds glare exposure and loss-of-illumination duration. | ASIL B / ASIL A (assumption; aligned with REQ-BODY-EXT-035 and REQ-BODY-EXT-032), FTTI <= 100 ms (illustrative) | REQ-BODY-EXT-032; REQ-BODY-EXT-035; REQ-BODY-EXT-043 | HIL timing measurement | SCN-BODY-EXT-022, SCN-BODY-EXT-024 |
| NFR-EXTDD-002 | SYS.2 / SWE.3 | WCET shall be <= 200 us for the 10 ms exterior-light control runnable, <= 120 us for the ADB zone runnable and <= 80 us for the 20 ms thermal derating runnable (illustrative); BCM lighting RAM <= 3 KB and ROM <= 24 KB (illustrative). | Deterministic scheduling on the BCM core with headroom for ASIL B monitoring. | QM / High | REQ-BODY-EXT-043; REQ-BODY-EXT-038 | Static WCET analysis and measurement | SCN-BODY-EXT-021, SCN-BODY-EXT-022 |
| NFR-EXTDD-003 | SYS.2 / SWE.4 | After all lighting functions end, exterior outputs shall be OFF and the LIN schedule stopped within 2 s (illustrative), each lamp ECU shall draw <= 100 microamps from KL30 in sleep (illustrative), and lighting control shall be restored within 200 ms (illustrative) of a valid LIN wake-up, CAN partial-network wake-up or hardwired hazard wake. | Always-connected lamp nodes must not drain the battery; wake latency bounds unlock and hazard response. | QM / High | REQ-BODY-EXT-044 | Bench current and wake test | SCN-BODY-EXT-026, SCN-BODY-EXT-029 |
| NFR-EXTDD-004 | SWE.3 | Channel fault confirmation latency shall be <= 200 ms (illustrative) after output ON, and the dipped-beam or AFS failure tell-tale shall be activated within 200 ms (illustrative) of fault confirmation and repeated at the next propulsion ON/OFF cycle. | Timely driver warning per UN R48 6.2.8.2 and 6.22.8.2. | QM / High | REQ-BODY-EXT-033; REQ-BODY-EXT-035 | Bench fault injection / HIL | SCN-BODY-EXT-023, SCN-BODY-EXT-027 |
| NFR-EXTDD-005 | SYS.1 | Dipped-beam failure DTC and latched tell-tale shall persist through the next propulsion cycle; non-safety transient channel faults shall heal after 3 consecutive fault-free drive cycles (illustrative) with freeze-frame retained in Dem. | Serviceability without masking a persistent legal failure. | QM / Medium | REQ-BODY-EXT-035; REQ-BODY-EXT-042 | UDS and Dem test | SCN-BODY-EXT-027 |

## Interface Requirements (IF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-EXTDD-001 | SYS.2 / SWE.2 | The BCM acting as LIN master shall verify expected node count and position order within 500 ms (illustrative) of LIN cluster wake-up before enabling address-dependent lamp functions, using `IF-BCM-LIGHT-001` event plus 20 ms periodic requests and `IF-BCM-LIGHT-002` 100 ms feedback with 1 s timeout (illustrative); missing, duplicated or wrong-position nodes shall store a DTC. | Deterministic position-to-function mapping after reset or lamp replacement. | QM / High | REQ-BODY-EXT-031; REQ-BODY-EXT-032; IF-BCM-LIGHT-001; IF-BCM-LIGHT-002 | HIL bench with daisy-chain node swap | SCN-BODY-EXT-024, SCN-BODY-EXT-026 |
| IF-EXTDD-002 | SYS.2 / SWE.2 | CAN FD (ISO 11898-2) shall carry camera object list, RLS ambient/rain, steering angle, vehicle speed and emergency braking logic to the lighting coordinator with E2E CRC and counter protection on safety-relevant signals and a 100 ms (illustrative) reception timeout; invalid frames shall not command ADB. | Protects against corrupted or stale perception data. | ASIL B (assumption), FTTI <= 100 ms (illustrative) | REQ-BODY-EXT-043; REQ-BODY-EXT-037; REQ-BODY-SYS-021 | CANoe / HIL fault injection | SCN-BODY-EXT-022, SCN-BODY-EXT-030 |
| IF-EXTDD-003 | SYS.2 / SWE.2 | Cluster tell-tale requests `IF-BCM-LIGHT-004` shall render main beam blue, dipped beam, position lamps, direction indicators and front fog green, rear fog yellow, hazard red or shared flashing indicators, non-flashing AFS failure and automatic main-beam active indication per UN R121, and shall not illuminate except for the indicated condition or a bulb check. | Regulated driver feedback on lighting state and failure. | QM / High | REQ-BODY-EXT-042; REQ-BODY-EXT-035; IF-BCM-LIGHT-004 | HIL tell-tale harness and vehicle inspection | SCN-BODY-EXT-023, SCN-BODY-EXT-030 |
| IF-EXTDD-004 | SWE.1 / SWE.2 | UDS over CAN FD (ISO 14229-1) and UDSonLIN (ISO 14229-7) shall support 0x19 ReadDTCInformation and 0x22 ReadDataByIdentifier; 0x2E WriteDataByIdentifier, 0x31 RoutineControl and 0x2F InputOutputControl shall require an authenticated 0x27 or 0x29 session where supported, and diagnostic lamp override shall be inhibited while the vehicle is moving. | Prevents unauthorized calibration and unsafe actuator override. | QM / High | REQ-BODY-EXT-045; REQ-BODY-EXT-033 | UDS test / penetration test | SCN-BODY-EXT-027, SCN-BODY-EXT-028 |
| IF-EXTDD-005 | SYS.2 | Hardwired fallback paths shall carry brake demand to stop lamps, a local hazard flash path to direction indicators, and a BCM/SBC limp-home line to the LED driver stage while KL30 remains above the 6.5 V keep-alive threshold (illustrative), with undervoltage DTC below that threshold. | Maintains legally required signalling when serial communication fails. | ASIL A (assumption; aligned with REQ-BODY-EXT-032) | REQ-BODY-EXT-032; REQ-BODY-EXT-041 | Bench fault injection and brown-out test | SCN-BODY-EXT-024, SCN-BODY-EXT-025 |

## Safety Requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-EXTDD-001 | SYS.1 | Safety Goal: prevent glare to other road users and preserve minimum road illumination and legal signalling under a single sensor, communication, LED-string or supply fault; the safe state is basic passing beam (Class C) with the required non-flashing failure tell-tale and remaining functional approved lamps. | HARA hazard of unintended glare and sudden night-time darkness. | ASIL B (assumption; aligned with REQ-BODY-EXT-035), FTTI <= 100 ms (illustrative) | REQ-BODY-EXT-035; REQ-BODY-EXT-043; REQ-BODY-EXT-032 | HARA / FTA / vehicle HIL | SCN-BODY-EXT-022, SCN-BODY-EXT-023, SCN-BODY-EXT-025 |
| SF-EXTDD-002 | SYS.2 | TSR: independently monitor camera/AFS control-signal plausibility, LED channel current and communication timeouts; gate the ADB zone mask and high-beam output with a hardware-disable path; default AUTO low beam ON at night; enforce freedom from interference between QM ADB comfort functions and the ASIL B low-beam fallback. | Independent monitoring and FFI prevent a QM ADB fault from defeating the safety fallback. | ASIL B / FTTI <= 100 ms (illustrative) | REQ-BODY-EXT-043; REQ-BODY-EXT-032; REQ-BODY-EXT-037 | FTA / HIL fault injection | SCN-BODY-EXT-022, SCN-BODY-EXT-024 |
| SF-EXTDD-003 | SWE.1 | SSR: verify E2E CRC and counter on camera object and RLS frames before ADB computation, check ambient illuminance, steering angle and vehicle speed ranges, apply 3-of-5 sensor debounce (illustrative), reject implausible values and report Dem events before any actuation. | Prevents corrupted sensor values from commanding glare or lamp extinction. | ASIL B (assumption) | REQ-BODY-EXT-037; REQ-BODY-EXT-043; REQ-BODY-EXT-038 | SIL / fault injection | SCN-BODY-EXT-021, SCN-BODY-EXT-022 |
| SF-EXTDD-004 | SWE.3 | Module safety mechanism: store the ADB and low-beam enable as complementary dual-inverted bytes, bound the zone-mask and derating lookup tables, isolate faulted LED channels, and latch the dipped-beam failure tell-tale until the next propulsion cycle. | Detects single-cell or bit-flip corruption of safety enables and preserves failure indication. | ASIL B (assumption; aligned with REQ-BODY-EXT-035) | REQ-BODY-EXT-035; REQ-BODY-EXT-033; REQ-BODY-EXT-034 | Unit test / SIL | SCN-BODY-EXT-023, SCN-BODY-EXT-027 |
| SF-EXTDD-005 | SWE.4 | Code-level safety guard: validate the dual-inverted enable pair and E2E status immediately before writing PWM registers, use a bounded loop over the fixed zone count, write outputs high-Z on any invalid state and call `Dem_SetEventStatus()` on rejection. | Last-line defensive pattern for ASIL B allocation (ISO 26262 Part 6, MISRA C:2025). | ASIL B (assumption) | REQ-BODY-EXT-032; REQ-BODY-EXT-043; REQ-BODY-EXT-045 | Static analysis / unit test | SCN-BODY-EXT-023, SCN-BODY-EXT-028 |

## Hardware Requirements (HWE)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-EXTDD-001 | HWE.1 | Dual-channel constant-current LED controller of the TI TPS92682-Q1 class shall provide SPI and PWM inputs, an SPI-programmable 10-bit PWM counter, per-channel P-channel gate driver, cycle-by-cycle current limit, output overvoltage/undervoltage, ILED overcurrent, LED undercurrent, open-pin diagnostics, thermal warning above 150 deg C typical and thermal shutdown above 175 deg C typical, plus a separate LH limp-home pin with independent SPI registers. | Datasheet-verified channel diagnostics and independent limp-home path. | QM / ASIL B capable SEooC (vendor claim) | REQ-BODY-EXT-033; REQ-BODY-EXT-034; REQ-BODY-EXT-032 | Datasheet review / bench fault injection | SCN-BODY-EXT-023 |
| HWE-EXTDD-002 | HWE.2 | LIN physical layer shall follow ISO 17987 single-wire, single-master operation up to 20 kbit/s; node position detection shall use a 4-wire switched daisy chain or a 5-wire SNPD-style scheme that keeps LIN symmetric so one slave fault does not disable downstream nodes; KL30 sleep current <= 100 microamps (illustrative) and keep-alive down to 6.5 V (illustrative). | Deterministic auto-addressing with graceful node-failure behaviour. | QM / High | REQ-BODY-EXT-031; REQ-BODY-EXT-032; REQ-BODY-EXT-044 | Bench node-swap and current measurement | SCN-BODY-EXT-024, SCN-BODY-EXT-026 |
| HWE-EXTDD-003 | HWE.3 | Matrix LED hardware shall provide per-LED or per-segment shutoff switches (matrix manager class), an LED-board temperature sensor, a calibrated cornering actuator with end-stop detection, hardwired brake and hazard inputs, and EMC qualification at component level. | Enables independent zone shutoff, thermal protection and communication-loss fallback. | QM / High | REQ-BODY-EXT-043; REQ-BODY-EXT-032; REQ-BODY-EXT-041 | Bench, thermal chamber and EMC test | SCN-BODY-EXT-022, SCN-BODY-EXT-025 |
| HWE-EXTDD-004 | HWE.2 / HWE.3 | System basis chip and power stage shall support wake on LIN, CAN partial networking and hardwired hazard, reverse-battery and load-dump protection per ISO 16750-2, and a hardware limp-home line bypassing BCM software to keep low beam and position lamps at a defined intensity. | Preserves essential lighting under BCM software or supply fault. | ASIL A (assumption; aligned with REQ-BODY-EXT-032) | REQ-BODY-EXT-032; REQ-BODY-EXT-035; REQ-BODY-EXT-044 | Bench brown-out / fault injection | SCN-BODY-EXT-025, SCN-BODY-EXT-029 |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-EXTDD-001 | SYS.1 | The vehicle shall provide compliant AFS and adaptive main-beam patterns within UN R48 6.22 and UN R149, shall switch off adaptive main beam and fall back to basic passing beam (Class C) when camera or AFS control-signal data is missing or implausible, and shall raise a non-flashing AFS failure tell-tale while degraded. | Prevents glare and maintains a type-approved minimum beam. | QM / High | REQ-BODY-EXT-043; REQ-BODY-EXT-035; REQ-BODY-EXT-042 | Vehicle and HIL test | SCN-BODY-EXT-022, SCN-BODY-EXT-023 |
| SYS1-EXTDD-002 | SYS.1 | The vehicle shall flash hazard at 90 +/- 30 flashes per minute including with propulsion OFF, activate ESS only above 50 km/h with the emergency braking logic signal present, and provide non-flashing welcome/goodbye courtesy lighting for up to 30 s (illustrative) with answer-back <= 3 s. | Legal signalling and OEM courtesy behaviour. | QM / High | REQ-BODY-EXT-041; REQ-BODY-EXT-039; REQ-BODY-EXT-040 | Vehicle and HIL test | SCN-BODY-EXT-029, SCN-BODY-EXT-030 |
| SYS2-EXTDD-001 | SYS.2 | Allocation: `ECU-BODY-BCM` / `SWC-BCM-LIGHT` arbitrates lighting mode, auto light control, welcome/goodbye, turn/hazard/ESS, tell-tales and LIN master discovery; the exterior lamp driver ECU (`SWC-LIGHT-BEAM`, `SWC-LIGHT-TURN`, `SWC-LIGHT-WELCOME`, `SWC-LIGHT-DIAG`) executes lamp requests, ADB zone masks, thermal derating and per-channel diagnostics; the instrument cluster renders tell-tales over CAN FD. | Consistent with the existing BCM and lighting-driver ECU architecture. | QM to ASIL B (assumption) | REQ-BODY-EXT-031; REQ-BODY-EXT-035; REQ-BODY-EXT-043; SWC-BCM-LIGHT | Architecture review / HIL integration | SCN-BODY-EXT-022, SCN-BODY-EXT-024, SCN-BODY-EXT-030 |
| SYS2-EXTDD-002 | SYS.2 | The system shall implement the degradation ladder full ADB -> AFS degraded / basic passing beam -> single-channel limp-home -> hardwired stop, indicator and position fallback, raising a DTC and the corresponding tell-tale at each transition while KL30 remains above 6.5 V (illustrative). | Graceful degradation without sudden total loss of lighting. | ASIL B / ASIL A (assumption) | REQ-BODY-EXT-032; REQ-BODY-EXT-035; REQ-BODY-EXT-034 | FMEA / HIL fault injection | SCN-BODY-EXT-023, SCN-BODY-EXT-025 |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-EXTDD-001 | SWE.1 | Software requirements shall specify E2E checks, signal timeouts, RLS plausibility and 3 s recovery (illustrative), LIN node-count verification within 500 ms (illustrative), channel fault reporting with channel ID and freeze frame, and the latched dipped-beam failure tell-tale. | Bidirectional SWE.1 refinement of the BCM and lamp ECU software contract. | QM to ASIL B (assumption) | REQ-BODY-EXT-031; REQ-BODY-EXT-033; REQ-BODY-EXT-037; REQ-BODY-EXT-035 | SIL / requirements inspection | SCN-BODY-EXT-022, SCN-BODY-EXT-024, SCN-BODY-EXT-027 |
| SWE2-EXTDD-001 | SWE.2 | AUTOSAR Classic software architecture on BCM and lamp ECUs shall allocate `SWC-BCM-LIGHT`, `SWC-BCM-PWR`, `SWC-BCM-DIAG`, `SWC-LIGHT-BEAM`, `SWC-LIGHT-TURN`, `SWC-LIGHT-WELCOME` and `SWC-LIGHT-DIAG` over the RTE/VFB, with BSW Com, Dem, Dcm, EcuM and WdgM and MCAL LIN, CAN FD, PWM and ADC drivers; an Adaptive camera perception service may feed the BCM via SOME/IP. | Mirrors the documented ECU SWC partitioning and permits zonal deployment. | QM to ASIL B (assumption) | REQ-BODY-EXT-043; REQ-BODY-EXT-044; SWC-BCM-LIGHT; SWC-LIGHT-DIAG | Integration test / architecture inspection | SCN-BODY-EXT-026, SCN-BODY-EXT-028 |
| SWE3-EXTDD-001 | SWE.3 | Module design shall define `ExtLight_CtrlRunnable` (10 ms), `Extdd_AdbControlRunnable` (10 ms), `Extdd_ThermalDeratingRunnable` (20 ms) and `Extdd_DiagReportRunnable` (100 ms), static const zone-mask and derating tables, complementary dual-inverted safety enables, and return codes EXTDD_RET_OK, EXTDD_RET_E2E_FAIL, EXTDD_RET_SENSOR_INVALID, EXTDD_RET_CHANNEL_FAULT, EXTDD_RET_THERMAL_DERATE and EXTDD_RET_OVERRIDE_DENIED. | Deterministic runnable timing and explicit error handling at module level. | ASIL B (assumption) | REQ-BODY-EXT-034; REQ-BODY-EXT-035; REQ-BODY-EXT-043 | Unit test / design inspection | SCN-BODY-EXT-023, SCN-BODY-EXT-027 |
| SWE4-EXTDD-001 | SWE.4 | Implementation shall comply with MISRA C:2025 and CERT C: static allocation only, bounded loop over the fixed zone count (16 zones, illustrative), explicit initialisation, dual-inverted enable verification before PWM register writes, E2E status guard and Dem reporting, and no diagnostic actuator override while vehicle speed exceeds 5 km/h (illustrative). | Prevents undefined behaviour and unsafe actuation in an ASIL B allocation. | ASIL B (assumption) | REQ-BODY-EXT-032; REQ-BODY-EXT-045; REQ-BODY-EXT-043 | Static analysis / unit test | SCN-BODY-EXT-023, SCN-BODY-EXT-028 |
| SWE4-EXTDD-002 | SWE.4 | Unit verification shall cover branch and MC/DC paths for sensor fault, E2E failure, thermal derating, open-load and short isolation, welcome/goodbye cancellation, hazard/ESS mutual exclusion and unauthenticated-write rejection. | Evidence for ISO 26262-6 unit verification and ASPICE 4.1 SWE.4. | QM to ASIL B (assumption) | REQ-BODY-EXT-033; REQ-BODY-EXT-037; REQ-BODY-EXT-041; REQ-BODY-EXT-045 | Unit test / MC/DC | SCN-BODY-EXT-027, SCN-BODY-EXT-028, SCN-BODY-EXT-030 |

## Security Requirements (ISO/SAE 21434)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-EXTDD-001 | SYS.2 / SWE.1 | The BCM and lamp ECUs shall reject unauthenticated UDS 0x2E, 0x31 and 0x2F requests and LIN auto-addressing or configuration frames that alter lamp addressing, calibration or actuator state after production lock, shall require an authenticated 0x27 or 0x29 session where supported, and shall log rejected attempts in Dem. | Prevents unauthorized re-addressing or deliberate glare induction. | QM / High | REQ-BODY-EXT-045; UN R155 | Penetration test / HIL diagnostic test | SCN-BODY-EXT-028 |
| SEC-EXTDD-002 | SWE.1 | Diagnostic lamp override shall be inhibited above 5 km/h (illustrative), ADB calibration writing shall be restricted to an authenticated workshop session with replay protection via an authenticated counter, and session keys shall be held in secured non-volatile storage. | Limits attack surface to stationary, authorised service contexts. | QM / High | REQ-BODY-EXT-045; REQ-BODY-EXT-043 | HIL diagnostic test / key-storage review | SCN-BODY-EXT-028 |
| SEC-EXTDD-003 | SYS.2 | TARA shall treat the camera object list, ADB zone mask, calibration data and LIN node address map as security assets; the design shall respect UN R155 CSMS and UN R156 SUMS interface constraints for authenticated OTA calibration updates. | ISO/SAE 21434 and R155/R156 alignment for externally reachable interfaces. | QM / High | REQ-BODY-EXT-045; REQ-BODY-EXT-031 | TARA / compliance audit | SCN-BODY-EXT-028 |
| SEC-EXTDD-004 | SWE.2 / SWE.4 | E2E counter, CRC and freshness checks shall be applied to CAN FD camera and RLS signals so that replayed or stale frames cannot force high beam or an unsafe ADB mask; security events shall be logged without exposing keys. | Defends against replay attacks causing glare or loss of illumination. | QM / High | REQ-BODY-EXT-043; REQ-BODY-EXT-045 | HIL replay test | SCN-BODY-EXT-022, SCN-BODY-EXT-028 |

## Level chains

### Functional / Algorithmic Chain

Chain record CH-BODY-EXTDD-001.

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-BODY-EXTDD-001 | Record | Chain record for advanced exterior lighting functional and algorithmic decomposition | REQ-BODY-EXT-043; SCN-BODY-EXT-022 | Bidirectional trace review |
| SYS.1 | SYS1-EXTDD-001 | Vehicle provides compliant AFS/ADB beam and cornering light, falling back to Class C basic passing beam with non-flashing AFS failure tell-tale on camera or AFS control-signal loss. | REQ-BODY-EXT-043; REQ-BODY-EXT-035; REQ-BODY-EXT-042 | HIL and vehicle test |
| SYS.2 | SYS2-EXTDD-001 | BCM arbitrates mode, auto light control, courtesy, hazard/turn/ESS and tell-tales; lamp ECU executes ADB mask, thermal derating and channel diagnostics over LIN/CAN FD with hardwired fallback. | REQ-BODY-EXT-031; REQ-BODY-EXT-035; REQ-BODY-EXT-043; SWC-BCM-LIGHT | Architecture review / HIL |
| SWE.1 | SWE1-EXTDD-001 | E2E checks, signal timeouts, RLS plausibility and 3 s recovery, LIN node-count verification, channel fault reporting and latched failure tell-tale. | REQ-BODY-EXT-031; REQ-BODY-EXT-033; REQ-BODY-EXT-037 | SIL / requirements inspection |
| SWE.3 | SWE3-EXTDD-001 | ExtLight_CtrlRunnable, Extdd_AdbControlRunnable, Extdd_ThermalDeratingRunnable and Extdd_DiagReportRunnable with static const zone-mask and derating tables and explicit return codes. | REQ-BODY-EXT-034; REQ-BODY-EXT-035; REQ-BODY-EXT-043 | Unit test / design inspection |
| SWE.4 | SWE4-EXTDD-001 | MISRA C:2025 static allocation, bounded zone loop, dual-inverted enable verification before PWM write, E2E guard, Dem reporting and speed-gated diagnostic override. | REQ-BODY-EXT-032; REQ-BODY-EXT-045; REQ-BODY-EXT-043 | Static analysis / unit test |

### Safety Chain (ISO 26262)

Chain record CH-BODY-EXTDD-002.

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CH-BODY-EXTDD-002 | Record | Chain record for ISO 26262 safety goal to code guard decomposition | REQ-BODY-EXT-035; REQ-BODY-EXT-032 | HARA / FTA / trace review |
| SYS.1 | SF-EXTDD-001 | Safety Goal: prevent glare and preserve minimum road illumination and legal signalling under single sensor, communication, LED-string or supply fault; safe state is basic passing beam plus failure tell-tale. | ASIL B (assumption) / FTTI <= 100 ms (illustrative) | REQ-BODY-EXT-035; REQ-BODY-EXT-043; REQ-BODY-EXT-032 | HARA / FTA / vehicle HIL |
| SYS.2 | SF-EXTDD-002 | TSR: independent plausibility monitoring, hardware-disable gate for ADB mask and high beam, fail-to-ON low beam, FFI between QM ADB and ASIL B fallback. | ASIL B / FTTI <= 100 ms (illustrative) | REQ-BODY-EXT-043; REQ-BODY-EXT-032; REQ-BODY-EXT-037 | FTA / HIL fault injection |
| SWE.1 | SF-EXTDD-003 | SSR: E2E CRC/counter checks, ambient/steering/speed plausibility, 3-of-5 debounce and Dem report before actuation. | ASIL B (assumption) | REQ-BODY-EXT-037; REQ-BODY-EXT-043; REQ-BODY-EXT-038 | SIL / fault injection |
| SWE.3 | SF-EXTDD-004 | Module safety mechanism: dual-inverted ADB and low-beam enable, bounded zone tables, channel isolation and latched dipped-beam failure tell-tale. | ASIL B (assumption) | REQ-BODY-EXT-035; REQ-BODY-EXT-033; REQ-BODY-EXT-034 | Unit test / SIL |
| SWE.4 | SF-EXTDD-005 | Code-level guard: complementary enable check and E2E status immediately before PWM write, high-Z outputs on invalid state, Dem_SetEventStatus() on rejection. | ASIL B (assumption) | REQ-BODY-EXT-032; REQ-BODY-EXT-043; REQ-BODY-EXT-045 | Static analysis / unit test |

### Non-Functional / Interface Chain

Chain record CH-BODY-EXTDD-003.

| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-BODY-EXTDD-003 | Record | Chain record for timing, resource and signal interface decomposition | REQ-BODY-EXT-044; REQ-BODY-EXT-031 | Timing and interface review |
| SYS.1 | NFR-EXTDD-001 | ADB shutoff reaction and lamp ECU fail-safe entry within 100 ms (illustrative); 90 +/- 30 flashes/min hazard and 2 s automatic low-beam response per UN R48. | REQ-BODY-EXT-032; REQ-BODY-EXT-035; REQ-BODY-EXT-043; REQ-BODY-EXT-041 | HIL timing measurement |
| SYS.2 | IF-EXTDD-001 | LIN master node discovery and position verification within 500 ms (illustrative); `IF-BCM-LIGHT-001` 20 ms periodic and `IF-BCM-LIGHT-002` 100 ms feedback with 1 s timeout (illustrative). | REQ-BODY-EXT-031; REQ-BODY-EXT-032; IF-BCM-LIGHT-001 | HIL bench with node swap |
| SWE.1 | NFR-EXTDD-002 | WCET <= 200 us control, <= 120 us ADB zones, <= 80 us thermal derating; RAM <= 3 KB and ROM <= 24 KB (illustrative). | REQ-BODY-EXT-043; REQ-BODY-EXT-038 | Static WCET analysis |
| SWE.3 | IF-EXTDD-004 | UDS 0x19/0x22 and authenticated 0x2E/0x31/0x2F with speed-gated override; Dem event reporting with channel ID and freeze frame. | REQ-BODY-EXT-045; REQ-BODY-EXT-033 | UDS test / unit test |
| SWE.4 | NFR-EXTDD-003 | Sleep <= 100 microamps per lamp ECU, outputs OFF and LIN stopped within 2 s, wake restoration within 200 ms (illustrative); static allocation only. | REQ-BODY-EXT-044 | Bench current and wake test / static analysis |

### Hardware and Domain Chain

Chain record CH-BODY-EXTDD-004.

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CH-BODY-EXTDD-004 | Record | Chain record for domain, regulation and hardware decomposition | REQ-BODY-EXT-041; REQ-BODY-EXT-031 | Regulation and architecture review |
| DOM | DOM-EXTDD-001 | UNECE R48/R148/R149/R121 installation, device and tell-tale scope; R150 retro-reflectors kept as a separate device family. | REQ-BODY-EXT-041; REQ-BODY-EXT-042; StR-BODY-EXT-002 | Regulation review |
| SYS.1 | SYS1-EXTDD-001 | Vehicle AFS/ADB and cornering beam fallback to Class C passing beam with AFS failure tell-tale. | REQ-BODY-EXT-043; REQ-BODY-EXT-035 | HIL / vehicle test |
| SYS.2 | SYS2-EXTDD-002 | Degradation ladder down to hardwired stop, indicator and position fallback while KL30 stays above 6.5 V (illustrative). | REQ-BODY-EXT-032; REQ-BODY-EXT-035 | FMEA / HIL fault injection |
| HWE.1 | HWE-EXTDD-001 | TPS92682-Q1-class dual-channel LED controller with per-channel diagnostics, 150 deg C typical thermal warning and 175 deg C typical shutdown, and LH limp-home pin. | REQ-BODY-EXT-033; REQ-BODY-EXT-034; REQ-BODY-EXT-032 | Datasheet review / bench |
| HWE.2 | HWE-EXTDD-002 | ISO 17987 LIN up to 20 kbit/s with symmetric SNPD/daisy-chain node position detection and low sleep current. | REQ-BODY-EXT-031; REQ-BODY-EXT-044 | Bench node-swap / current test |
| HWE.3 | HWE-EXTDD-003 | Matrix LED shutoff switches, LED-board thermal sensing, cornering actuator and hardwired brake/hazard paths; SBC limp-home line per HWE-EXTDD-004. | REQ-BODY-EXT-043; REQ-BODY-EXT-032; REQ-BODY-EXT-041 | Bench / thermal chamber / EMC |

## Vehicle-to-Stack Context Diagram

Chain record CH-BODY-EXTDD-005; traced to `REQ-BODY-EXT-035`, `REQ-BODY-EXT-043`, `SCN-BODY-EXT-022`, `SCN-BODY-EXT-023`.

```mermaid
flowchart TD
    V["Vehicle / Driver"] --> D["Body Domain / Regulatory Context"]
    D --> SEN["Camera / RLS / Steering / Brake Inputs"]
    D --> ECU["ECU-BODY-BCM + Exterior Lamp Driver ECUs"]
    SEN --> ECU
    ECU --> HW["LED Matrix Drivers / Limp-Home Hardware"]
    ECU --> SWC["SWC-BCM-LIGHT + SWC-LIGHT-BEAM + SWC-LIGHT-DIAG"]
    SWC --> MOD["Extdd_AdbControlRunnable / Thermal Derating"]
    MOD --> CODE["SWE.4 MISRA C Guards / E2E / Dem / Dual-Inverted Enable"]
    CODE --> HW
    HW --> VEH["Beam / Turn / Hazard / Tell-Tale Output"]
```

## System Architecture Diagram

Chain record CH-BODY-EXTDD-006; matrix-LED system architecture traced to `REQ-BODY-EXT-031`, `REQ-BODY-EXT-032`, `REQ-BODY-EXT-033`, `REQ-BODY-EXT-034`, `REQ-BODY-EXT-043`, `SCN-BODY-EXT-022`, `SCN-BODY-EXT-024`.

```mermaid
flowchart LR
    subgraph SENS["Vehicle Sensors"]
        CAM["Front Camera Object List"]
        RLS["Rain / Light Sensor"]
        STR["Steering Angle and Wheel Speed"]
        BRK["Brake Switch and ESS Logic"]
    end
    subgraph BCM["ECU-BODY-BCM"]
        LIGHT["SWC-BCM-LIGHT / Mode Arbitrator"]
        LINM["LIN Master Discovery"]
        DIAGB["Dem / Dcm / Telltale Request"]
    end
    subgraph LAMP["Front Matrix Lamp ECU"]
        ADB["ADB Zone Controller"]
        THERM["Thermal and Channel Diagnostics"]
        CORN["Cornering Actuator"]
        DRV["Dual-Channel LED Drivers"]
    end
    subgraph REAR["Rear and Side Lamp Nodes"]
        REARL["Turn / Stop / Position / Reverse"]
    end
    subgraph POWER["Supply and Safe-State Path"]
        KL30["KL30 and SBC"]
        HWLH["Hardwired Limp-Home Line"]
    end
    subgraph NET["Networks"]
        CANFD["CAN FD Body Backbone"]
        LIN["LIN Lighting Sub-Bus"]
    end
    CAM --> CANFD
    RLS --> LIN
    STR --> CANFD
    BRK --> CANFD
    CANFD --> LIGHT
    LIGHT --> LINM
    LINM --> LIN
    LIN --> ADB
    LIN --> REARL
    LIN --> THERM
    ADB --> DRV
    THERM --> DRV
    ADB --> CORN
    DRV --> BEAM["Matrix LED Zones and Basic Passing Beam"]
    CANFD --> DIAGB
    DIAGB --> CLUST["Instrument Cluster Telltales"]
    KL30 --> BCM
    KL30 --> LAMP
    KL30 --> REARL
    HWLH --> DRV
    HWLH --> REARL
    BRK --> HWLH
```

## Functional and Algorithmic Flow Diagram

Chain record CH-BODY-EXTDD-007; ADB shutoff algorithm flow traced to `REQ-BODY-EXT-036`, `REQ-BODY-EXT-037`, `REQ-BODY-EXT-038`, `REQ-BODY-EXT-043`, `REQ-BODY-EXT-034`, `REQ-BODY-EXT-033`, `SCN-BODY-EXT-021`, `SCN-BODY-EXT-022`, `SCN-BODY-EXT-023`.

```mermaid
flowchart TD
    A["10 ms ADB Cycle Start"] --> B{"E2E CRC and Counter OK"}
    B -->|"no"| SAFE["Basic Passing Beam Class C + AFS Fail Telltale + Dem"]
    B -->|"yes"| C{"Camera Quality and RLS Plausible"}
    C -->|"no"| SAFE
    C -->|"yes"| D["Debounce 3 of 5 Samples and Ambient Hysteresis"]
    D --> E{"Auto Light Conditions Met"}
    E -->|"no"| OFF["Dipped Beam OFF or Manual State"]
    E -->|"yes"| F["Detect Oncoming and Leading Objects"]
    F --> G["Compute Zone Shutoff Mask and Cornering Angle"]
    G --> H{"Temperature above Warning"}
    H -->|"yes"| I["Apply Thermal Derating Curve"]
    H -->|"no"| J["Nominal Zone Duty"]
    I --> K["Validate Dual-Inverted ADB Enable"]
    J --> K
    K -->|"invalid"| SAFE
    K -->|"valid"| L["Write PWM and Matrix Shutoff Registers"]
    L --> M{"Open-Load or Short or Overcurrent"}
    M -->|"yes"| ISO["Isolate Faulted Channel + Limp-Home + Tell-Tale + DTC"]
    M -->|"no"| DONE["ADB Active"]
    ISO --> SAFE
```

## Interaction Sequence Diagram

Chain record CH-BODY-EXTDD-008; camera and rain-sensor fault injection and recovery traced to `REQ-BODY-EXT-037`, `REQ-BODY-EXT-043`, `REQ-BODY-EXT-042`, `REQ-BODY-EXT-035`, `SCN-BODY-EXT-022`, `SCN-BODY-EXT-027`.

```mermaid
sequenceDiagram
    participant DRV as Driver
    participant SEN as Camera and RLS
    participant BCM as ECU-BODY-BCM
    participant SWC as SWC-BCM-LIGHT
    participant RTE as AUTOSAR RTE
    participant LAMP as Front Matrix Lamp ECU
    participant DEM as Dem and Dcm
    participant TST as Diagnostic Tester

    DRV->>BCM: Light switch AUTO and high beam request
    BCM->>SEN: Request object list and ambient lux
    SEN-->>BCM: E2E protected camera objects and RLS lux
    BCM->>SWC: RTE read with E2E check
    SWC->>RTE: Write ADB zone mask and ADB enable pair
    RTE->>LAMP: IF-BCM-LIGHT-001 lamp request
    LAMP-->>BCM: IF-BCM-LIGHT-002 channel status OK
    Note over SEN,BCM: Fault injection: camera frame loss and RLS stuck implausible
    SEN-->>BCM: Missing camera E2E counter and stuck lux value
    BCM->>SWC: E2E fail and sensor timeout flags
    SWC->>RTE: Write ADB disable and basic passing beam request
    RTE->>LAMP: ADB OFF and Class C passing beam ON
    SWC->>DEM: Report AFS degraded and RLS invalid events
    SWC->>BCM: Request non-flashing AFS failure tell-tale
    BCM-->>DRV: Cluster tells driver of degraded lighting
    TST->>DEM: UDS 0x19 ReadDTCInformation
    DEM-->>TST: DTC and freeze frame with channel ID
    Note over SEN,BCM: Recovery: valid camera and RLS data for 3 s
    SEN-->>BCM: Valid E2E frames and plausible lux
    BCM->>SWC: Clear fault flags after debounce
    SWC->>RTE: Re-enable ADB zone mask
    RTE->>LAMP: ADB active request
    SWC->>DEM: Heal RLS invalid event
```

## SWC and Software Architecture Diagram

Chain record CH-BODY-EXTDD-009; traced to `REQ-BODY-EXT-031`, `REQ-BODY-EXT-032`, `REQ-BODY-EXT-043`, `REQ-BODY-EXT-044`, `REQ-BODY-EXT-045`, `SWC-BCM-LIGHT`, `SWC-LIGHT-BEAM`, `SWC-LIGHT-DIAG`.

```mermaid
flowchart TD
    subgraph APP_BCM["BCM AUTOSAR Classic Application Layer"]
        SWL["SWC-BCM-LIGHT: Mode Arbitrator"]
        SWP["SWC-BCM-PWR: Sleep and Wake"]
        SWD["SWC-BCM-DIAG: UDS SecurityAccess"]
        RUN1["ExtLight_CtrlRunnable 10 ms"]
        RUN2["WelcomeGoodbyeRunnable 20 ms"]
    end
    subgraph APP_LAMP["Lighting Driver AUTOSAR Classic Application Layer"]
        SWB["SWC-LIGHT-BEAM: ADB and Thermal"]
        SWT["SWC-LIGHT-TURN: Hazard and Turn"]
        SWW["SWC-LIGHT-WELCOME"]
        SWLD["SWC-LIGHT-DIAG: Channel Faults"]
        RUN3["Extdd_AdbControlRunnable 10 ms"]
        RUN4["Extdd_ThermalDeratingRunnable 20 ms"]
        RUN5["Extdd_DiagReportRunnable 100 ms"]
    end
    subgraph ADAPT["Adaptive Perception Option"]
        PER["Camera Service over SOME/IP"]
    end
    subgraph RTE_LAYER["RTE and VFB"]
        RTEB["BCM RTE and IF-BCM-LIGHT-001/002/004"]
        RTEL["Lamp ECU RTE"]
    end
    subgraph BSW["AUTOSAR BSW"]
        COM["Com and E2E Protection"]
        DEM["Dem and Dcm"]
        ECUM["EcuM and WdgM"]
    end
    subgraph MCAL["MCAL"]
        DRV["LIN / CAN FD / PWM / ADC / DIO"]
    end
    SWL --> RUN1
    SWL --> RUN2
    SWB --> RUN3
    SWB --> RUN4
    SWLD --> RUN5
    PER --> RTEB
    RUN1 --> RTEB
    RUN2 --> RTEB
    RTEB <--> COM
    COM <--> RTEL
    RUN3 --> RTEL
    RUN4 --> RTEL
    RUN5 --> RTEL
    SWD --> DEM
    SWLD --> DEM
    SWP --> ECUM
    RTEB --> BSW
    RTEL --> BSW
    BSW --> DRV
    DRV --> HWIO["LED Drivers and Hardwired Fallback"]
```

## State Flow and State Machine

Chain record CH-BODY-EXTDD-010; deep-dive lighting state machine traced to `REQ-BODY-EXT-032`, `REQ-BODY-EXT-034`, `REQ-BODY-EXT-035`, `REQ-BODY-EXT-039`, `REQ-BODY-EXT-040`, `REQ-BODY-EXT-041`, `REQ-BODY-EXT-043`, `SCN-BODY-EXT-023`, `SCN-BODY-EXT-029`, `SCN-BODY-EXT-030`.

```mermaid
stateDiagram-v2
    [*] --> SLEEP
    SLEEP --> WELCOME: authenticated unlock and propulsion OFF
    SLEEP --> HAZARD_WAKE: hazard switch active
    WELCOME --> OFF: timeout or lock or low battery or speed above 5 km/h
    WELCOME --> OFF: propulsion start
    HAZARD_WAKE --> TURN_HAZARD_ACTIVE: hazard request valid
    OFF --> MANUAL: manual switch position
    OFF --> AUTO_BEAM: AUTO switch and valid RLS below 1000 lx
    MANUAL --> AUTO_BEAM: switch to AUTO and dark ambient
    AUTO_BEAM --> ADB_ACTIVE: valid camera and high beam permitted
    AUTO_BEAM --> RLS_FALLBACK: RLS invalid above 1 s and AUTO selected
    ADB_ACTIVE --> CORNERING_ACTIVE: steering angle and speed above threshold
    CORNERING_ACTIVE --> ADB_ACTIVE: steering centred
    ADB_ACTIVE --> THERMAL_DERATE: driver temperature above warning
    THERMAL_DERATE --> ADB_ACTIVE: hysteresis recovery
    THERMAL_DERATE --> LIMP_HOME: temperature above shutdown
    ADB_ACTIVE --> AFS_FAIL_SAFE: camera or AFS control signal missing
    RLS_FALLBACK --> AUTO_BEAM: valid RLS for 3 s
    AFS_FAIL_SAFE --> AUTO_BEAM: valid camera and AFS restored
    AUTO_BEAM --> GOODBYE: propulsion OFF and lock with courtesy enabled
    GOODBYE --> SLEEP: timeout or low battery or propulsion restart
    MANUAL --> TURN_HAZARD_ACTIVE: turn or hazard or ESS request
    TURN_HAZARD_ACTIVE --> MANUAL: request cleared and hazard OFF
    LIMP_HOME --> FAIL_SAFE: supply below keep-alive or unrecoverable channel fault
    AFS_FAIL_SAFE --> FAIL_SAFE: dipped-beam failure confirmed
    FAIL_SAFE --> AUTO_BEAM: fault healed and enable pair valid
    OFF --> SLEEP: all functions ended within 2 s
```

## Module Design and Code-Level Design

Chain record CH-BODY-EXTDD-011; traced to `SWE3-EXTDD-001`, `SWE4-EXTDD-001`, `SF-EXTDD-004`, `SF-EXTDD-005`, `REQ-BODY-EXT-032`, `REQ-BODY-EXT-034`, `REQ-BODY-EXT-035`, `REQ-BODY-EXT-043`, `REQ-BODY-EXT-045`.

**SWE.3 module contract** (all budgets and event IDs *(illustrative)*):

| Field | Contract |
|---|---|
| Module and runnables | `Extdd_AdbControlRunnable()` in 10 ms OS task; `Extdd_ThermalDeratingRunnable()` in 20 ms task; `Extdd_DiagReportRunnable()` in 100 ms task; `E2E_P01Check()` executed before the 10 ms runnable |
| Input ports | `Rte_Read_CameraObjectList()` (CAN FD E2E P01), `Rte_Read_RlsAmbientLx()`, `Rte_Read_RlsRainState()`, `Rte_Read_VehSpdKph()`, `Rte_Read_SteerAngleDeg()`, `Rte_Read_ChannelFaultMask()`, `Rte_Read_DriverTempDegC()`, `Rte_Read_DiagOverrideReq()`, `Rte_Read_AuthSession()` |
| Output ports | `Rte_Write_AdbZoneMask()` (16 zone duties, illustrative), `Rte_Write_BasicPassingBeam()`, `Rte_Write_TelltaleAfsFail()`, `Dem_SetEventStatus()` for `EXTDD_EV_AFS_DEGRADED`, `EXTDD_EV_SENSOR_PLAUS`, `EXTDD_EV_CHANNEL_FAULT`, `WdgM_CheckpointReached()` |
| Internal data | `e_ExtddState` (state enum), `u8_AdbEnable` and `u8_AdbEnableInv` (dual-inverted bytes), `au8_AdbZoneMask[16]`, `u8_SensorDebounceCnt`, `u8_TempDegC`, `u8_RlsRecoveryCnt`, static const `t_ExtddZoneDeratePct[16]` in flash |
| Error handling and return codes | `EXTDD_RET_OK`, `EXTDD_RET_E2E_FAIL`, `EXTDD_RET_SENSOR_INVALID`, `EXTDD_RET_CHANNEL_FAULT`, `EXTDD_RET_THERMAL_DERATE`, `EXTDD_RET_OVERRIDE_DENIED`; any non-OK result forces basic passing beam, clears the ADB enable pair and reports Dem |
| Budgets | WCET <= 120 us, RAM <= 3 KB shared BCM lighting allocation, ROM <= 24 KB, static allocation only, ASIL B *(assumption)* |

**SWE.4 code-level pattern** (MISRA C:2025 / CERT C; thresholds, event names and zone count illustrative):

```c
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#define EXTDD_ZONE_COUNT_U8          (16U)
#define EXTDD_ADB_OK_U8              (0xA5U)
#define EXTDD_ADB_INV_U8             (0x5AU)
#define EXTDD_SPD_OVERRIDE_KPH_U16   (5U)
#define EXTDD_TEMP_WARN_DEGC_U8      (150U)
#define EXTDD_TEMP_SHUT_DEGC_U8      (175U)
#define EXTDD_CAM_QUALITY_MIN_U8     (2U)

typedef enum
{
    EXTDD_STATE_BASIC_BEAM = 0,
    EXTDD_STATE_ADB_ACTIVE,
    EXTDD_STATE_THERMAL_DERATE,
    EXTDD_STATE_FAIL_SAFE
} ExtddStateType;

typedef struct
{
    uint8 u8_E2EStatus;
    uint8 u8_CameraQuality;
    uint8 u8_RlsValid;
    uint16 u16_AmbientLx;
    uint16 u16_VehSpdKph;
    uint8 u8_TempDegC;
    uint8 u8_ChannelFaultMask;
    uint8 u8_DiagOverrideReq;
    uint8 u8_AuthSession;
} ExtddInputType;

static const uint8 t_ExtddZoneDeratePct[EXTDD_ZONE_COUNT_U8] =
{
    100U, 100U, 100U, 100U, 100U, 100U, 100U, 100U,
    100U, 100U,  85U,  70U,  50U,  25U,   0U,   0U
};

static ExtddStateType e_ExtddState = EXTDD_STATE_BASIC_BEAM;
static uint8 u8_AdbEnable = 0U;
static uint8 u8_AdbEnableInv = 0xFFU;
static uint8 au8_AdbZoneMask[EXTDD_ZONE_COUNT_U8] = {0U};

static bool Extdd_EnablePairValid(uint8 u8_Enable, uint8 u8_EnableInv)
{
    bool b_Valid = false;
    if ((u8_Enable == EXTDD_ADB_OK_U8) && (u8_EnableInv == EXTDD_ADB_INV_U8))
    {
        b_Valid = true;
    }
    return b_Valid;
}

void Extdd_AdbControlRunnable(const ExtddInputType * const pst_Input)
{
    uint8 u8_ZoneIdx = 0U;
    bool b_SensorsValid = false;
    bool b_OverrideDenied = false;

    if (pst_Input == NULL)
    {
        e_ExtddState = EXTDD_STATE_FAIL_SAFE;
        u8_AdbEnable = 0U;
        u8_AdbEnableInv = 0xFFU;
        (void)Dem_SetEventStatus(EXTDD_EV_SENSOR_PLAUS, DEM_EVENT_STATUS_FAILED);
    }
    else
    {
        b_OverrideDenied = ((pst_Input->u8_DiagOverrideReq != 0U) &&
                            (pst_Input->u8_AuthSession == 0U) &&
                            (pst_Input->u16_VehSpdKph > EXTDD_SPD_OVERRIDE_KPH_U16));

        /* SF-EXTDD-003: E2E and plausibility before ADB computation */
        b_SensorsValid = ((pst_Input->u8_E2EStatus == 0U) &&
                          (pst_Input->u8_CameraQuality >= EXTDD_CAM_QUALITY_MIN_U8) &&
                          (pst_Input->u8_RlsValid != 0U) &&
                          (pst_Input->u8_ChannelFaultMask == 0U) &&
                          (b_OverrideDenied == false) &&
                          (pst_Input->u8_TempDegC < EXTDD_TEMP_SHUT_DEGC_U8));

        if (b_SensorsValid == false)
        {
            /* SF-EXTDD-001: safe state is basic passing beam plus AFS tell-tale */
            e_ExtddState = EXTDD_STATE_BASIC_BEAM;
            u8_AdbEnable = 0U;
            u8_AdbEnableInv = 0xFFU;
            (void)Dem_SetEventStatus(EXTDD_EV_AFS_DEGRADED, DEM_EVENT_STATUS_FAILED);
        }
        else if (pst_Input->u8_TempDegC >= EXTDD_TEMP_WARN_DEGC_U8)
        {
            e_ExtddState = EXTDD_STATE_THERMAL_DERATE;
            u8_AdbEnable = EXTDD_ADB_OK_U8;
            u8_AdbEnableInv = EXTDD_ADB_INV_U8;
        }
        else
        {
            e_ExtddState = EXTDD_STATE_ADB_ACTIVE;
            u8_AdbEnable = EXTDD_ADB_OK_U8;
            u8_AdbEnableInv = EXTDD_ADB_INV_U8;
        }

        /* SWE4-EXTDD-001: bounded loop, static const derating table */
        for (u8_ZoneIdx = 0U; u8_ZoneIdx < EXTDD_ZONE_COUNT_U8; u8_ZoneIdx++)
        {
            if ((e_ExtddState == EXTDD_STATE_ADB_ACTIVE) ||
                (e_ExtddState == EXTDD_STATE_THERMAL_DERATE))
            {
                au8_AdbZoneMask[u8_ZoneIdx] = t_ExtddZoneDeratePct[u8_ZoneIdx];
            }
            else
            {
                au8_AdbZoneMask[u8_ZoneIdx] = 0U;
            }
        }

        /* SF-EXTDD-005: dual-inverted enable verified immediately before actuation */
        if ((Extdd_EnablePairValid(u8_AdbEnable, u8_AdbEnableInv) == true) &&
            ((e_ExtddState == EXTDD_STATE_ADB_ACTIVE) ||
             (e_ExtddState == EXTDD_STATE_THERMAL_DERATE)))
        {
            (void)Rte_Write_AdbZoneMask(au8_AdbZoneMask);
            (void)Rte_Write_BasicPassingBeam(0U);
        }
        else
        {
            (void)Rte_Write_AdbZoneOff();
            (void)Rte_Write_BasicPassingBeam(1U);
            (void)Rte_Write_TelltaleAfsFail(1U);
        }
    }

    (void)WdgM_CheckpointReached(EXTDD_SE_ID, EXTDD_CP_ADB_RUNNABLE);
}
```

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| UN R48 governs installation of lighting and light-signalling devices; automatic dipped beam switches ON within 2 s below 1,000 lx, OFF after more than 5 s and no more than 300 s above 7,000 lx, with manufacturer discretion between 1,000 lx and 7,000 lx; 300 ms engineering ON target is not a regulatory value. | [UN Regulation No. 48 consolidated text (EUR-Lex 2026/2595)](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng); [reality-check corrections](../../../../../docs/reality-check/REALITY_CHECK_REPORT.md) | Standard (Verified); 300 ms `(illustrative)` |
| UN R48 hazard and ESS: direction indicators flash 90 +/- 30 times per minute, first light within 1 s and first extinction within 1.5 s; hazard works when propulsion cannot be started; ESS only above 50 km/h with the emergency braking logic signal of UN R13 or R13-H, OFF when that signal ends or hazard is active; exterior courtesy lamps shall not flash and answer-back signal <= 3 s. | [UN R48 paragraphs 5.15, 6.5.9, 6.6.9, 6.23.7, 6.24.9, 6.27.9.4](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) | Standard (Verified); supports `REQ-BODY-EXT-039..042` |
| UN R48 5.12.1 and 5.24: dipped/main/front fog may substitute front position lamps only if the failure switches front position lamps ON automatically; temporary fail-safe replacement of rear position lamp is allowed with similar colour, intensity and position plus a dashboard tell-tale; AFS failure tell-tale is non-flashing and AFS degrades to basic passing beam per 6.22.8.2. | [UN R48 paragraphs 5.12.1, 5.24, 6.22.8.2, 6.22.8.3](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) | Standard (Verified); supports limp-home ladder and `REQ-BODY-EXT-035` |
| UN R148 covers Light Signalling Devices (LSD) such as direction indicators, stop, position and hazard lamps; UN R150 covers Retro-Reflective Devices (RRD) and imposes no active lamp-control requirement. | [UNECE 1958 Agreement addenda, Regulations 141-160](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160); [reality-check sources](../../../../../docs/reality-check/SOURCES.md) | Standard (Verified); scope discipline only |
| UN R149 covers Road Illumination Devices (RID) including headlamps, AFS and ADB; paragraph 4.13 requires a failure signal when a light source or LED module fails. | [UN R149 (CELEX 42021X1720)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:42021X1720); [UN R149 Rev.1 Amend.3](https://unece.org/sites/default/files/2025-02/R149r1am3e.pdf) | Standard (Verified); supports `REQ-BODY-EXT-035` and `-043` |
| UN R121 tell-tale colours: main beam blue, passing beam and direction indicators green, hazard red or shared flashing indicators, rear fog yellow; tell-tales shall not emit light except for the indicated condition or bulb check. | [UN R121 (CELEX 42016X0108(01))](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:42016X0108(01)) | Standard (Verified); supports `REQ-BODY-EXT-042` |
| TPS92682-Q1 dual-channel LED controller: 10-bit SPI-programmable PWM counter, cycle-by-cycle current limit, output OV/UV, ILED overcurrent, LED undercurrent, open-pin diagnostics, thermal warning above 150 deg C typical, thermal shutdown above 175 deg C typical, and LH limp-home pin with separate SPI registers. | [TI TPS92682-Q1 datasheet](https://www.ti.com/lit/ds/symlink/tps92682-q1.pdf) | Vendor claim (Verified datasheet) |
| LIN auto-addressing: 3-wire star needs pre-programmed IDs; 4-wire switched daisy chain propagates a fault; TI SNPD 5-wire scheme keeps LIN symmetric so one slave fault does not disable downstream nodes. LIN is single-master up to 20 kbit/s per ISO 17987. | [TI SLDA038, Automatic Slave Node Position Detection](https://www.ti.com/lit/an/slda038/slda038.pdf); [ISO 17987-1 catalogue](https://www.iso.org/standard/85125.html) | Vendor claim / Standard; supports `REQ-BODY-EXT-031` |
| Matrix headlamp control architecture: HELLA LED headlamp ECU with 4/6/8 channels, 32 individually controlled matrix LEDs, CAN bus and LIN outputs; TI adaptive headlamp reference with CAN FD at 1 Mbit/s and matrix managers. | [HELLA TechWorld, Electronic control units in LED headlamps](https://www.hella.com/techworld/za/technical/automotive-lighting/electronic-control-units-in-contemporary-vehicles-with-led-headlamps); [CiA CAN Newsletter 3/2020](https://www.can-cia.org/fileadmin/cia/documents/publications/cnlm/september_2020/20-3_p14_cnlm_semiconductors_for_automotive_lighting_solutions_olga_fischer_cia.pdf) | Vendor claim; supports `REQ-BODY-EXT-043` |
| ISO 26262:2018, ISO 21448:2022, ISO/SAE 21434:2021, ISO 14229-1/-7, ISO 11898-2, ISO 16750-2, ISO 24089 and ASPICE 4.1 provide the safety, SOTIF, security, diagnostic, bus, electrical-load, update and process basis; UN R155/R156 require CSMS and SUMS. | [ISO 26262-3](https://www.iso.org/standard/68385.html); [ISO/SAE 21434](https://www.iso.org/standard/70918.html); [ISO 14229-1](https://www.iso.org/standard/87962.html); [ISO 14229-7](https://www.iso.org/standard/81381.html); [ISO 11898-2](https://www.iso.org/standard/67244.html); [ISO 16750-2](https://www.iso.org/standard/76119.html); [UNECE R155/R156 press release](https://unece.org/press/un-regulations-cybersecurity-and-software-updates-pave-way-mass-roll-out-connected-vehicles); [ASPICE 4.1](https://www.automotivespice.com/) | Standard (Verified) |
| FTTI <= 100 ms, ADB shutoff <= 100 ms, channel fault confirmation <= 200 ms, debounce 3 of 5 at 100 ms, 500 ms LIN node discovery, 100 microamps sleep current, 6.5 V keep-alive, 16 ADB zones, WCET/RAM/ROM budgets and all DTC/event IDs. | No universal regulatory or datasheet value; engineering targets to be calibrated against OEM HARA, sensor supplier and LED driver configuration. | (illustrative) / (assumption) |

## References

1. [Decomposition Standard](../../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - accessed 2026-12-26; Level-Chain Playbook (`../../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - accessed 2026-12-26.
2. [AutoEngResearch exterior lighting deep dive](../exterior-lighting.md) (`REQ-BODY-EXT-031..045`, `SCN-BODY-EXT-021..030`) - accessed 2026-12-26.
3. [AutoEngResearch exterior lighting function page](../../03-functions/exterior-lighting.md) (`REQ-BODY-EXT-011..030`, `SCN-BODY-EXT-011..020`) - accessed 2026-12-26.
4. [SWC-BCM-LIGHT](../../../../../ecus/bcm/swcs/SWC-BCM-LIGHT.md), [SWC-LIGHT-BEAM](../../../../../ecus/lighting-driver/swcs/SWC-LIGHT-BEAM.md), [SWC-LIGHT-DIAG](../../../../../ecus/lighting-driver/swcs/SWC-LIGHT-DIAG.md) - accessed 2026-12-26.
5. [UN Regulation No. 48 (consolidated text 2026/2595, EUR-Lex)](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) - accessed 2026-12-25; Standard.
6. [UN Regulation No. 121 ([2016/18], EUR-Lex CELEX 42016X0108(01))](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:42016X0108(01)) - accessed 2026-12-25; Standard.
7. [UN Regulation No. 149 ([2021/1720], EUR-Lex CELEX 42021X1720)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:42021X1720); [UN R149 Rev.1 Amend.3](https://unece.org/sites/default/files/2025-02/R149r1am3e.pdf) - accessed 2026-12-25; Standard.
8. [UNECE 1958 Agreement addenda, Regulations 141-160 (R148, R149, R150, R155, R156)](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160) - accessed 2026-12-25; Standard.
9. [Texas Instruments TPS92682-Q1 datasheet](https://www.ti.com/lit/ds/symlink/tps92682-q1.pdf) - accessed 2026-12-25; Vendor claim.
10. [Texas Instruments SLDA038, Automatic Slave Node Position Detection](https://www.ti.com/lit/an/slda038/slda038.pdf) - accessed 2026-12-25; Vendor claim.
11. [HELLA TechWorld, Electronic control units in contemporary vehicles with LED headlamps](https://www.hella.com/techworld/za/technical/automotive-lighting/electronic-control-units-in-contemporary-vehicles-with-led-headlamps) - accessed 2026-12-25; Vendor claim.
12. [CiA CAN Newsletter 3/2020, Semiconductors for automotive lighting solutions](https://www.can-cia.org/fileadmin/cia/documents/publications/cnlm/september_2020/20-3_p14_cnlm_semiconductors_for_automotive_lighting_solutions_olga_fischer_cia.pdf) - accessed 2026-12-25; Vendor claim.
13. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25; Standard.
14. [ISO 26262-3:2018](https://www.iso.org/standard/68385.html); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 14229-7:2022](https://www.iso.org/standard/81381.html); [ISO 11898-2](https://www.iso.org/standard/67244.html); [ISO 17987-1:2025](https://www.iso.org/standard/85125.html); [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) - accessed 2026-12-25; Standard.
15. [UNECE press release, UN R155 and UN R156](https://unece.org/press/un-regulations-cybersecurity-and-software-updates-pave-way-mass-roll-out-connected-vehicles) - accessed 2026-12-25; Standard context.
16. [Reality-check SOURCES](../../../../../docs/reality-check/SOURCES.md) and [Reality-check report](../../../../../docs/reality-check/REALITY_CHECK_REPORT.md) - accessed 2026-12-26.

---
*See also: [Decomposition standard](../../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)*
