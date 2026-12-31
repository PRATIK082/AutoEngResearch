# ECU-ZONE-ZCU Working Concept: Power, Wiring, Timing, Diagnostics, and Degradation

**ECU ID:** ECU-ZONE-ZCU  
**Scope:** Working-concept design for the illustrative zonal controller: power distribution architecture, power budget, pin/interface allocation, startup/shutdown timing, diagnostic concept, update failsafe, and degradation behaviour.  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Related:** [ECU-ZONE-ZCU README](README.md) - [architecture](architecture.md) - [requirements trace](requirements-trace.md) - [SWC-ZC-POWER](swcs/SWC-ZC-POWER.md) - [SWC-ZC-GATEWAY](swcs/SWC-ZC-GATEWAY.md) - [SWC-ZC-IO](swcs/SWC-ZC-IO.md) - [SWC-ZC-UPDATE](swcs/SWC-ZC-UPDATE.md)

## 1. Purpose and Assumptions

This page is the engineering "working concept" for `ECU-ZONE-ZCU`: how power is distributed and protected, how the power budget is split, how pins and interfaces are allocated, how startup/shutdown is timed, how diagnostics and update work, and how the zone controller degrades when parts fail. All numeric values are **engineering assumptions (illustrative)** unless a standard or the body requirements catalogue is cited. They are starting points for a real OEM specification, not measured production data.

Assumptions:

- The ZCU is a body/zone controller with 12 V nominal supply, 8-24 eFuse or high-side switch channels, 2-4 CAN FD channels, 2-6 LIN master channels, one or two automotive Ethernet ports, and (ZCU-H variant only) an application SoC with Adaptive AUTOSAR.
- The vehicle power-mode model follows the industry-common OFF / STANDBY-SLEEP / ACC / RUN-READY / CRANK / service-update model described in [power modes](../../book/01-vehicle-ee-architecture/power-modes.md); the exact OEM state machine overrides this baseline.
- Supply conditions follow the body requirements `REQ-BODY-SYS-006` to `REQ-BODY-SYS-009`: 9-16 V operating range (ISO 16750-2:2023 code C), defined reset at voltage drop, cold-crank behaviour and load-dump / reverse-polarity immunity ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25; [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md)).

## 2. Power Distribution Architecture

The ZCU replaces discrete fuses and relays with a **smart eFuse / high-side switch array** that switches, limits and monitors each load group. Each channel has a hardware current limit and thermal shutdown that work without software, plus SPI control and analog feedback to the safety MCU. The software safety element in partition P2 monitors current, voltage and temperature and latches faults; the hardware path is the independent second element of the ASIL B(D)+B(D) decomposition (illustrative; ISO 26262-9:2018 clause 5, as cited by `REQ-BODY-SYS-025`).

```mermaid
flowchart LR
    KL30["KL30 battery supply"] --> PROT["Reverse polarity and load dump protection"]
    PROT --> EF["Smart eFuse and high-side switch array"]
    PROT --> SBC["SBC / PMIC and safety MCU supply"]
    EF --> G1["Safety group: lighting feeders, wiper, safety ECU supply"]
    EF --> G2["Comfort group 1: seat heaters, HVAC blower, mirror heat"]
    EF --> G3["Comfort group 2: accessory outlets, ambient and welcome lighting"]
    EF --> KA["Keep-alive group: hazard, alarm, door lock wake"]
    SBC --> MCU["Safety MCU, SoC and transceiver rails"]
```

**Load group policy (illustrative)**

| Group | Example channels | Supply state | Shedding priority | Notes |
|---|---|---|---|---|
| Safety group | Low beam, position, turn/brake lamps, wiper low speed, safety ECU feeder | On in RUN/CRANK; hazard/position keep-alive allowed in STANDBY | Last to shed | Redundant channel or alternative path where required; protection is the ASIL-rated function |
| Comfort group 1 | Seat heating/ventilation, HVAC blower, mirror heating | On in RUN; optionally ACC | Shed first at COMFORT_1/2 | High current; thermal contribution |
| Comfort group 2 | Accessory outlets, ambient lighting, welcome/goodbye lighting | On in RUN/ACC | Shed first | Non-safety; easy to defer |
| Keep-alive group | Hazard lamps, alarm, door-lock wake, welcome pre-trigger | Configurable in STANDBY/SLEEP | Never shed while wake-capable | Dominates quiescent current; must be budgeted explicitly |

**Protection behaviour (per eFuse channel, illustrative)**

- **Soft-start / inrush control:** channel enable ramps the output with a configured slew rate and a current limit for the inrush window (for example 50-200 ms, illustrative) before switching to the nominal limit.
- **Two-level overcurrent:** hardware fast trip (below 1 ms, illustrative) for short circuit; software-defined warning threshold with debounce for overload.
- **Over-temperature:** eFuse die temperature and board NTC monitored; derating starts before thermal shutdown; latched shutdown with hysteresis recovery.
- **Retry policy:** configurable per channel: latched off, or limited retry (for example 3 attempts, illustrative) with cool-down; safety channels follow the safety concept, comfort channels latch off and report a DTC.
- **Open-load detection:** current below threshold while enabled; reported as DTC (lamp-out telltale request to the BCM/cluster via the gateway).
- **Keep-alive channels** are configured separately so that a zone sleep does not drop hazard/alarm functions that are legally or functionally required with ignition off.

## 3. Power Budget and Thermal Envelope

### 3.1 Power budget (illustrative)

| Block | Run current / power (illustrative) | Sleep current (illustrative) | Notes |
|---|---|---|---|
| Safety MCU + SBC/PMIC | 0.3-0.6 W | 30-100 uA | SBC low-power mode with wake logic and RTC |
| Application SoC + RAM (ZCU-H) | 2-6 W (peak higher during boot) | 0 (rail off in sleep) | Dynamic power depends on SOME/IP and update load |
| Ethernet PHY (100BASE-T1, illustrative) | 0.2-0.4 W per port | 10-50 uA per port if wake-capable | Sleep/wake capability of the PHY must be confirmed with the vendor |
| CAN FD transceiver (partial networking) | 0.1-0.3 W | 10-40 uA per channel | Wake-on-frame masks configured |
| LIN transceivers | 0.05-0.15 W per channel | 5-20 uA per channel | Master pull-up dominates when active |
| eFuse array logic + leakage | 0.1-0.3 W | 10-50 uA total (leakage, keep-alive channels excluded) | Load currents are external and budgeted separately |
| **ZCU total, sleep** | - | **Target: within the OEM-allocated share of `REQ-BODY-SYS-005`** | The catalogue's 100 uA per ECU is an illustrative placeholder; a zone controller with Ethernet wake and keep-alive eFuse channels will likely need an explicit, larger allocation (engineering assumption) |

### 3.2 Load current budget (illustrative, external loads)

| Load group | Example continuous current | Inrush / peak | Channel limit (illustrative) | Thermal note |
|---|---|---|---|---|
| Exterior lighting (LED) | 1-5 A per feeder | Low | 7.5-10 A | Low heat in the eFuse |
| Halogen/legacy lamp feeders | 5-10 A per lamp | High inrush | 15-20 A | Channel thermal derating matters |
| Wiper motor | 5-15 A | Stall current | 20-30 A | Stall detection and park position |
| Seat heater | 5-10 A per seat | Moderate | 15 A | Shed at COMFORT_1 |
| HVAC blower | 5-20 A | High inrush | 25-30 A | Shed at COMFORT_2 |
| Accessory outlet | 10-15 A | Moderate | 15-20 A | Shed first |

These values are engineering assumptions; real values come from the load list, wire gauge, fuse coordination and thermal simulation. Board thermal design must keep the eFuse array within its junction-temperature limits at worst-case ambient (`REQ-BODY-SYS-011`), and the zone location decision (cabin vs engine bay vs rear quarter) changes the thermal envelope.

### 3.3 Thermal and power-budget management (`REQ-ZC-POWER-007`)

- The zone power budget tracks the sum of active channel currents against the zone alternator/DC-DC allocation and the eFuse thermal model.
- Before a limit is reached, the SWC sheds comfort groups in order (COMFORT_1 -> COMFORT_2 -> SAFETY_ONLY) and requests a lower blower/seat duty cycle; safety loads stay on.
- Recovery uses hysteresis (voltage/SoC recovery for a dwell time, or temperature drop below the derating threshold) to avoid oscillation.

## 4. Pin and Interface Allocation

| Interface class | Count (illustrative) | Device / interface | Purpose | Notes |
|---|---|---|---|---|
| KL30 supply inputs | 2 (redundant) | Protected battery inputs | Power stage and logic supply | Reverse-polarity and load-dump protection; separate logic and power feeds |
| KL15 / ignition sense | 1 | Digital input (debounced) | Run enable / wake | Also derivable from network power-mode request |
| Ground | Multiple | Power ground and signal ground | Load return and logic reference | Star-point and EMC considerations |
| Smart eFuse channels | 8-24 | SPI control, analog current/voltage sense, fault flags | Zone load switching and protection | Hardware current limit independent of MCU |
| PWM outputs | 8 | Timer/PWM driver | Motor speed, blower, dimming | Current feedback via eFuse or shunt |
| H-bridge / motor pre-driver | 0-4 | PWM + direction + feedback | Window, seat, mirror motors (if powered locally) | Safety monitoring in P2 for anti-pinch path |
| High-side drivers (non-eFuse) | 4-8 | PWM / digital | Small loads, sensors supply | Diagnostic feedback |
| Hardwired digital inputs | 16-24 | Dio with wetting current | Door/latch switches, hazard switch, wake inputs | 10 ms sampling, 20 ms debounce (illustrative) |
| Analog inputs | 8-12 | ADC | NTC temperatures, potentiometers, voltage sense | Filtering and plausibility checks |
| CAN FD | 2-4 | CAN FD transceiver / controller | Body zone bus, chassis or powertrain segment, diagnostics | Partial networking on wake-capable channels |
| LIN master | 2-6 | LIN transceiver / UART-LIN | Body sub-networks (rain/light sensor, seat panel, HVAC panel, mirror, ambient lighting) | Schedule tables per cluster |
| Automotive Ethernet | 1-2 ports | 100BASE-T1 / 1000BASE-T1 PHY or switch | Backbone to HPC and other zones, DoIP, SOME/IP, OTA | Time sync and VLAN/firewall support |
| Debug / production | 1 | Secured JTAG/SWD, UART log | Programming, EOL test, trace | Locked in series life; unlock only with authenticated service access |

## 5. Startup, Shutdown, and Wake Timing Budget

| Phase | Events | Budget (illustrative) | Source / note |
|---|---|---|---|
| Wake detection | Transceiver or local input wakes the SBC/PMIC; wake source validated (20 ms debounce) | 5-20 ms | `REQ-ZC-POWER-003` |
| Safe boot | HSM verifies bootloader, hypervisor and partition signatures; P2 starts, BIST, eFuse safe state | 30-70 ms | `REQ-BODY-SYS-018`; secure boot before application |
| Classic body bring-up | NvM restore, COM/CanIf/LinIf start, routing ready, P1 accepts network commands | Cumulative wake to network-ready at most 100 ms | `REQ-BODY-SYS-003` (illustrative) |
| eFuse restoration | SWC-ZC-POWER restores last valid channel configuration and enables requested groups with soft-start | Within the power-mode transition budget | `REQ-ZC-POWER-003`, `REQ-BODY-SYS-001` (200 ms illustrative) |
| Adaptive services | OS boot, SOME/IP stack, time sync, UCM ready | 1.5-2 s | Illustrative; does not gate body functions |
| Power-mode transition | Mode request applied to all SWCs and eFuse groups | At most 200 ms | `REQ-BODY-SYS-001` |
| Load shutdown | Motors parked, outputs off; eFuse groups off in priority order | At most 200 ms after mode OFF | `REQ-ZC-IO-007`, `REQ-ZC-POWER-001` |
| Sleep entry | NM no-communication for 5 s, then sleep entry | At most 1 s after the 5 s condition | `REQ-BODY-SYS-002` |
| Failure timeout | Any shutdown step not acknowledged | Global shutdown timeout 2 s, then PMIC removes rails | Engineering assumption |

**Wake path notes**

- Wake-capable CAN FD transceivers can filter wake frames (ID/DLC/data masks) in low-power mode, so non-matching bus traffic does not wake the application (`REQ-BODY-SYS-004`, `REQ-ZC-GATEWAY-006`; [AUTOSAR CAN Network Management](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf), accessed 2026-12-25).
- Local wake inputs (door/latch switch, hazard switch) wake the SBC; after debounce the Classic partition validates the wake source before enabling eFuse groups.
- The update coordinator can veto sleep while an activation is in progress (`REQ-ZC-UPDATE-006`), but never beyond the power-hold timeout if battery voltage approaches the low threshold.

## 6. Diagnostic Concept

### 6.1 UDS services (ISO 14229-1:2026)

| Service | Use in the ZCU | Access / constraint |
|---|---|---|
| 0x10 DiagnosticSessionControl | Default, extended, programming sessions; session timeout per ISO 14229-2 timing | Programming session only through the update path |
| 0x11 ECUReset | Hard and soft reset; reset reason recorded | Extended session or authenticated |
| 0x14 ClearDiagnosticInformation | Clear DTC group | Extended session and security access where required by OEM policy |
| 0x19 ReadDTCInformation | DTC status, snapshot and extended data | Read-only |
| 0x22 ReadDataByIdentifier | Software versions, RXSWIN, hardware part number, battery voltage, eFuse channel status, temperature, LIN/CAN status | Read-only |
| 0x27 SecurityAccess / 0x29 Authentication | Unlock protected services; certificate-based authentication preferred where supported | Seed/key or certificate; rate-limited, attempt counter and delay |
| 0x28 CommunicationControl | Enable/disable normal and network-management communication | Extended session; must not disable safety-relevant reception without a defined state |
| 0x2E WriteDataByIdentifier | Variant coding, configuration parameters | Security access, plausibility check, write to NvM, audit log |
| 0x2F InputOutputControlByIdentifier | Actuator test for lamps, motors, channels | Security access, standstill (speed below 5 km/h illustrative), 30 s limit, logged |
| 0x31 RoutineControl | eFuse self-test, LIN schedule test, channel calibration, erase/check routines | Security access and session constraints |
| 0x34-0x37 | Download/transfer for Classic bootloader flashing | Programming session, authenticated, inactive bank only |
| 0x3E TesterPresent | Keep session alive | Standard |
| 0x85 ControlDTCSetting | Suppress DTC setting during test | Extended session; restored on timeout |

Service list and semantics follow [UDS services and transports](../../book/03-platform/diagnostics/uds-services.md) and the [diagnostics platform](../../book/03-platform/diagnostics/README.md). Transports: DoIP at the ZCU Ethernet edge ([ISO 13400-2:2025](https://www.iso.org/standard/13400-2), accessed 2026-12-25), ISO-TP on CAN FD ([ISO 15765-2:2024](https://www.iso.org/standard/84211.html), accessed 2026-12-25), UDSonLIN for LIN slaves ([ISO 14229-7:2022](https://www.iso.org/standard/81381.html), accessed 2026-12-25). Timing requirements follow `REQ-BODY-SYS-015` and the diagnostic specification of the OEM.

### 6.2 Symbolic DTC classes

Numeric DTC values come from the OEM diagnostic specification; the names below are symbolic and illustrative.

| Symbolic DTC | Detection | Reaction | Recovery / healing |
|---|---|---|---|
| ZCU_EFUSE_OVERCURRENT | Hardware fault flag + current above limit | Channel off, latch, DTC snapshot (current, temperature, mode) | Service clear or power cycle per retry policy |
| ZCU_EFUSE_OPEN_LOAD | Current below threshold while enabled | DTC, lamp-out telltale request to BCM/cluster | Heal after valid load / service |
| ZCU_EFUSE_OVERTEMP | Die/board temperature above threshold | Derate, then shutdown above limit | Hysteresis recovery after cool-down |
| ZCU_IO_SHORT_GND / SHORT_BAT | Driver feedback / voltage plausibility | Channel off, DTC | Service / power cycle |
| ZCU_IO_STUCK | Input unchanged while implausible or redundant path mismatch | Substitute value, DTC | Heal after state change |
| ZCU_LIN_TIMEOUT | Missing frames on a LIN cluster | Signal invalid, default value, DTC | Heal after valid frames |
| ZCU_CAN_BUSOFF | CAN controller bus-off | Stop TX on channel, CanSM recovery, DTC | Heal after bus-off recovery |
| ZCU_NM_TIMEOUT | Network-management message missing | Hold wake / report DTC, keep safety functions | Heal on NM traffic |
| ZCU_BATTERY_UNDERVOLTAGE | KL30 or battery sensor below threshold | Load shedding, DTC | Hysteresis recovery |
| ZCU_UPDATE_VERIFY / ACTIVATE / ROLLBACK | UCM result | Update aborted, bank unchanged, rollback, DTC and security event | Retry campaign after fix |
| ZCU_CONFIG_CRC | CRC mismatch of routing/power/IO configuration | Fall back to last known-good configuration, DTC | Service rewrite |
| ZCU_SECURITY_EVENT | Firewall violation, auth failure, debug unlock attempt | Drop/log, rate-limit, security event to P4 | Security incident process (ISO/SAE 21434) |

### 6.3 Diagnostic access and logging

- Actuator tests and coding are only possible in a secured extended session, with standstill interlock and time limits; each actuation is logged with the synchronized timestamp and time-base status ([SWC-ZC-IO](swcs/SWC-ZC-IO.md#6-requirements), `REQ-ZC-IO-008`).
- Diagnostic routing through the gateway enforces address and session rules and cannot be used to bypass the firewall ([SWC-ZC-GATEWAY](swcs/SWC-ZC-GATEWAY.md#6-requirements), `REQ-ZC-GATEWAY-004`, `REQ-ZC-GATEWAY-008`).
- Dem stores DTC status, snapshot and extended data; aging and healing follow the AUTOSAR Diagnostic Event Manager behaviour ([AUTOSAR CP SWS Dem R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), accessed 2026-12-25).

## 7. Update and Failsafe Concept

- **A/B banks:** two software banks (A and B) with a bootloader-controlled swap marker in non-volatile memory. The active bank is never erased or written during an update (`REQ-ZC-UPDATE-002`).
- **UCM / bootloader:** Adaptive AUTOSAR Update and Configuration Management (UCM) orchestrates campaigns on the ZCU-H variant ([AUTOSAR AP UCM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), accessed 2026-12-25); Classic software on the safety MCU is updated through the Classic flash bootloader / FOTA mechanism ([AUTOSAR CP FOTA explanation R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf), accessed 2026-12-25). Both paths share the same campaign state machine in [SWC-ZC-UPDATE](swcs/SWC-ZC-UPDATE.md).
- **Preconditions:** vehicle standstill, power mode permitting update, battery voltage/SoC above threshold or charger connected, no active safety actuation, package compatible with the hardware/software variant (`REQ-ZC-UPDATE-001`). Thresholds are illustrative and set by the OEM.
- **Signature verification:** package hash and signature are verified in the HSM against the OEM campaign key; anti-rollback version counters prevent downgrade to a vulnerable version (`REQ-ZC-UPDATE-003`).
- **Power-fail-safe flashing:** each chunk is written with offset and CRC to the inactive bank; the committed offset is stored so an interrupted download resumes. Activation is a single atomic marker write. On boot, the bootloader reads the marker, starts the new bank in trial mode and increments a boot-attempt counter; the application confirms health, otherwise the counter exceeds its limit (illustrative 3 attempts) and the bootloader reverts to the previous bank (`REQ-ZC-UPDATE-004`).
- **Power hold:** during download, verification and activation, SWC-ZC-UPDATE requests a power hold from SWC-ZC-POWER. If the battery drops below the abort threshold before activation, the update aborts without touching the active bank (`REQ-ZC-UPDATE-006`).
- **Regulatory context:** software update management system (SUMS) obligations, RXSWIN software identification and restoration of the previous version or a safe state follow UNECE R156 and ISO 24089 ([UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-25). Platform context is in the [OTA software update platform](../../book/03-platform/ota/README.md) and [HPC software stack - update and configuration management](../../book/03-platform/hpc/hpc-software-stack.md).

## 8. Degradation and Limp-Home Modes

| Fault scenario | Detection | Immediate reaction | Degraded function | Recovery |
|---|---|---|---|---|
| Short circuit on a safety lighting feeder | eFuse hardware trip + P2 monitor | Channel off and latched; DTC; limiter limits retries | Keep redundant channel / alternative lamp path; telltale request to driver | Service inspection; healing only after fault cleared |
| Comfort feeder overload | eFuse current above threshold | Channel off; DTC | Comfort function unavailable; safety loads unaffected | Limited retry or service reset |
| Battery voltage dip / low SoC | KL30 ADC or battery sensor | Load shedding COMFORT_1/2 then SAFETY_ONLY; DTC | Safety lighting, wiper low speed, defrost/demist and door unlock retained | Hysteresis recovery when voltage/SoC recovers |
| CAN FD bus-off on one channel | CAN controller / CanSM | Stop TX on failed channel; other channels keep routing; DTC | Body functions on failed segment degrade to defaults / local control | Automatic bus-off recovery; DTC healing |
| LIN cluster timeout | LIN master frame timeout | Signals invalid, configured defaults; DTC | Local fallback (for example manual light switch, wiper default speed) | Heal after valid frames |
| Hardwired switch or sensor fault | Plausibility / stuck detection | Substitute value; DTC | Function uses default or redundant sensor | Heal after state change |
| Adaptive partition crash (ZCU-H) | Hypervisor health monitor | Restart P3; P1/P2 continue; log event | SOME/IP proxy and UCM temporarily unavailable; CAN FD/LIN routing continues in P1 | Automatic restart; campaign state resumed from NvM |
| Safety partition fault | WdgM, lockstep/clock monitor, external watchdog | Safe state: eFuses inhibited by hardware default; no unintended actuation | Zone loads off; vehicle falls back to mechanical/other-zone paths where present | Reset and re-test; DTC snapshot for diagnostics |
| HSM unavailable | Crypto driver error / boot self-test | Boot blocked (fail-secure) if secure boot cannot be verified; runtime: update and protected diagnostics disabled | Safety functions continue (P2 does not depend on HSM for safe state) | Reset; service action |
| Overtemperature of eFuse array | NTC / die temperature | Derate comfort loads, then shut down above limit | Comfort functions restricted; safety loads kept until thermal shutdown limit | Hysteresis recovery; thermal investigation |
| Power loss during update | Bootloader swap marker and boot counter | Resume download after reboot, or boot previous bank | Normal functions from previous valid bank | Retry campaign once powered and preconditions met |
| Configuration CRC error | Startup configuration check | Factory-default safe configuration; DTC | Conservative behaviour (all channels off until valid coding) | Re-code via secured diagnostic session |

Degradation philosophy: **safety-relevant loads keep priority; comfort loads are shed first; no single QM failure may cause an unintended actuation or remove the safe state.** This is consistent with `REQ-BODY-SYS-027` and `REQ-BODY-SYS-026`, and with `StR-BODY-PWR-001` to `StR-BODY-PWR-005` in [body stakeholder needs](../../book/02-domains/body/04-requirements/stakeholder-needs.md).

## 9. Verification Approach

| Area | Method | Examples |
|---|---|---|
| Power modes and wake | HIL test, bench timing measurement | Mode transition matrix, wake-source matrix, 100 ms wake / 200 ms transition measurement (`REQ-BODY-SYS-001`, `-003`) |
| Sleep current | Bench current measurement, vehicle soak | Measure SBC, transceiver, SoC rail and eFuse leakage against the allocated budget (`REQ-BODY-SYS-005`) |
| eFuse protection | HIL with programmable electronic load and short-circuit fixture | Short-circuit trip, overload retry, thermal derating, open-load detection; measure hardware and software reaction times |
| Supply robustness | ISO 16750-2:2023 test bench | Voltage drop, cold crank, load dump, reverse polarity (`REQ-BODY-SYS-006` to `-009`) |
| IO and LIN | HIL with switch bounce generator, motor load bench, LIN rest-bus simulation | Debounce boundary, stall current, LIN timeout, sleep/wake outputs off |
| Gateway and diagnostics | HIL with CAN FD rest bus, Ethernet switch, DoIP tester, gPTP grandmaster | Routing latency, E2E fault injection, DoIP-to-LIN routing, firewall and fuzz tests |
| Update | HIL with programmable power supply and backend simulator | Power cut during erase/write/swap/trial boot, signature failure, rollback, resume, replayed campaign |
| Safety / FFI | Fault injection, analysis, review | MPU/MMU/SMMU trap tests, QM load stress on shared cores, E2E channel tests, DFA review |
| Environmental / EMC | Chamber and EMC laboratory | Operating temperature (`REQ-BODY-SYS-011`), EMC immunity and emissions (`REQ-BODY-SYS-010`, UN R10) |

## 10. Open Questions and References

### Open questions

- Sleep-current allocation for a zone controller with Ethernet wake and keep-alive eFuses: the 100 uA illustrative figure in `REQ-BODY-SYS-005` needs an OEM decision and measurement.
- Actual load list, wire gauges, fuse coordination and thermal simulation to replace the illustrative channel and load-current values.
- Whether the zone location is cabin, rear quarter or engine bay: this changes the ambient temperature range, sealing and cooling concept.
- Battery sensor interface (LIN or CAN) and whether direct KL30 voltage measurement is sufficient as a fallback.
- Update abort thresholds for battery voltage/SoC and the allowed power-hold duration; who owns campaign retry policy (backend or vehicle master).
- Whether LIN slaves are updated through the LIN master (flash over LIN) or replaced as assemblies; this drives the subordinate update design.
- Detailed diagnostic DID/DTC numbering and security-access levels from the OEM diagnostic specification.

### References

1. [ISO 16750-2:2023 - Road vehicles - Electrical loads](https://www.iso.org/standard/76119.html) - accessed 2026-12-25.
2. [ISO 26262 package (all parts)](https://www.iso.org/publication/PUB200262.html) - accessed 2026-12-25.
3. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
4. [ISO 24089:2023 - Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-25.
5. [ISO 14229-1:2026 - Unified diagnostic services, application layer](https://www.iso.org/standard/87962.html); [ISO 14229-7:2022 - UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25.
6. [ISO 13400-2:2025 - Diagnostic communication over IP (DoIP)](https://www.iso.org/standard/13400-2) - accessed 2026-12-25.
7. [ISO 15765-2:2024 - DoCAN transport protocol](https://www.iso.org/standard/84211.html) - accessed 2026-12-25.
8. [ISO 11898-2:2016 - CAN physical layer](https://www.iso.org/standard/67244.html); [ISO 17987-1:2025 - LIN Part 1](https://www.iso.org/standard/85125.html) - accessed 2026-12-25.
9. [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25.
10. [AUTOSAR CP R25-11 - Specification of Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25.
11. [AUTOSAR CP R25-11 - Specification of CAN Network Management](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf) - accessed 2026-12-25.
12. [AUTOSAR AP R25-11 - Specification of Update and Configuration Management](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) - accessed 2026-12-25.
13. [AUTOSAR CP R25-11 - Explanation of Firmware Over-The-Air](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf) - accessed 2026-12-25.
14. [BMW - Vier Superbrains fuer die Neue Klasse (press release PDF, German)](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) - accessed 2026-12-25 (vendor claim for Smart eFuses in zone controllers).
15. [Aptiv - Zone controller whitepaper (PDF)](https://www.aptiv.com/docs/default-source/white-papers/2026_aptiv_whitepaper_zonecontroller.pdf) - accessed 2026-12-25.
