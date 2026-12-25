# ECU-ADAS-DC: ADAS/AD Domain Controller

**ECU ID:** ECU-ADAS-DC  
**Domain:** ADAS / Automated Driving  
**Folder:** `ecus/adas-domain-controller/`  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

> **Conventions:** **normative** = standard or regulation; **vendor** = datasheet/OEM/silicon-vendor claim; **assumption** = engineering estimate; *(illustrative)* = example value not sourced from a standard. This is an illustrative reference ECU, not a specific product. Related files: [architecture.md](architecture.md), [working-concept.md](working-concept.md), [requirements-trace.md](requirements-trace.md), and the four SWC pages under `swcs/`.

ECU-ADAS-DC is a mixed-criticality ADAS/AD domain controller that hosts perception, sensor fusion, behaviour/motion planning, vehicle-interface arbitration and driver monitoring for SAE J3016 Level 0-3 driving functions in the illustrative reference scope ([SAE J3016_202609](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles), accessed 2026-12-25). The domain boundaries, public examples and safety/security context are in the [ADAS/AD domain README](../../book/02-domains/adas/README.md).

## 1. Role and Scope

**In scope**

- Environmental perception from cameras, radar, LiDAR and ultrasonic sensors, with time synchronisation, object detection/tracking, sensor fusion and sensor health monitoring ([SWC-ADAS-PERCEPT](swcs/SWC-ADAS-PERCEPT.md)).
- Behaviour planning, path/trajectory and longitudinal/lateral motion-request generation for ACC, LKA, AEB and low-speed manoeuvre interfaces, plus planning safety supervision and ODD/driver-state handling ([SWC-ADAS-PLAN](swcs/SWC-ADAS-PLAN.md)); function scope is illustrative.
- Vehicle interface to chassis (ESC, EPS, brake-by-wire), powertrain (VCU/inverter) and body (BCM) via CAN FD and SOME/IP, request arbitration, actuator firewall and gateway/FFI ([SWC-ADAS-VIF](swcs/SWC-ADAS-VIF.md)).
- Camera-based driver monitoring (gaze/head pose/fatigue/distraction, IR illumination, privacy, fallback) ([SWC-ADAS-DMS](swcs/SWC-ADAS-DMS.md)).
- Independent safety monitoring and fallback/MRM execution on a safety island, hypervisor partitioning, HSM-backed secure boot/update, time synchronisation, diagnostics and UDS/DoIP services.

**Out of scope / boundary**

| Function | Owner | Interface to ECU-ADAS-DC |
|---|---|---|
| Brake pressure, steering motor drive, ABS/ESC/TCS stability interventions | Chassis ECUs (ESC, EPS, brake-by-wire) | ADAS sends E2E-protected motion requests; chassis arbitrates and executes; returns wheel speeds, steering angle, yaw rate, brake/actuator status ([chassis domain](../../book/02-domains/chassis/README.md)) |
| Torque coordination, gear/park execution, inverter control, HV safety | Powertrain VCU/ECU | ADAS sends torque/gear/park requests; VCU arbitrates against driver/ESC and returns torque limits, gear state ([powertrain domain](../../book/02-domains/powertrain/README.md)) |
| Lamps, telltales, wipers, sensor cleaning/heating actuators, door/latch acquisition | Body/BCM and zonal controllers | VIF forwards warning/telltale/hazard/cleaning requests and consumes door/open state and power mode ([body domain](../../book/02-domains/body/README.md)) |
| HMI rendering, chimes, cluster/HUD display | Cockpit/infotainment domain | ADAS supplies warning/takeover/feature-status requests; HMI renders them ([infotainment domain](../../book/02-domains/infotainment/README.md)) |
| V2X OBU, GNSS receiver, HD-map delivery, cellular/OTA download, PKI | Connectivity domain | V2X warnings, GNSS/time and map data delivered over the vehicle network ([connectivity domain](../../book/02-domains/connectivity/README.md)) |
| Network backbone, Ethernet switching/TSN configuration, CAN/LIN routing, zonal power distribution | E/E architecture and zonal controllers | Controller is one Ethernet/CAN FD node; gateway enforces routing/TSN ([E/E architecture](../../book/01-vehicle-ee-architecture/README.md), [gateways and networks](../../book/01-vehicle-ee-architecture/gateways-and-networks.md)) |
| Airbag/crash sensing and restraint deployment | Restraint ECU | Crash status/severity consumed for post-crash behaviour; ADAS does not deploy restraints |
| Sensor firmware/serialiser hardware, camera/lidar optics and cleaning mechanics | Sensor suppliers/body | Drivers/IO and body/zonal actuators; ADAS requests cleaning/heating |

**Operating context.** The controller serves L0-L2 assistance (AEB, ACC, LKA, parking, DMS warnings) and, where the vehicle supports it, L3 automated driving inside an ODD with a fallback-ready user and safety-island MRM path ([ADAS domain README](../../book/02-domains/adas/README.md); SAE J3016). It is not a drive-by-wire replacement: actual actuation authority remains in chassis/powertrain ECUs, with independent arbitration and limits.

## 2. Variants and Hardware Baseline

The hardware below is an **illustrative reference baseline** (engineering assumptions; not a vendor datasheet or bill of materials). Vendor examples are cited only to show that such building blocks exist in the market.

| Variant | Compute SoC (illustrative class) | Safety island / MCU | Memory (illustrative) | Safety (illustrative) | Typical Use |
|---|---|---|---|---|---|
| ADCU-L2 | Heterogeneous SoC with CPU/GPU/NPU/ISP, 5-15 TOPS class; TI Jacinto 7 / NXP S32G class example | On-die lockstep safety island or external lockstep safety MCU (Cortex-R52/R52+ or Cortex-M7 class) + external watchdog/PMIC | 8-16 GB LPDDR, 64-128 GB flash | ASIL B main compute, ASIL D safety island/vehicle interface | L0-L2 assistance: AEB, ACC, LKA, parking, DMS; no L3 fallback |
| ADCU-L2PLUS | High-performance SoC, 50-500+ TOPS class; NVIDIA DRIVE AGX Orin/Thor or Qualcomm Snapdragon Ride/Ride Flex class example | On-die lockstep safety island plus optional external safety MCU for CAN FD/vehicle interface | 16-64 GB LPDDR, 128-256 GB flash | ASIL B(D) / ASIL D safety island; decomposed planning/vehicle path | L2+ highway assist, urban assistance, parking; optional L3-ready architecture |
| ADCU-L3 | High-performance SoC with redundant compute or dual-SoC option; safety island plus independent external safety MCU and redundant power/network paths (illustrative) | Lockstep safety island + external ASIL D safety MCU; independent watchdog/PMIC; redundant CAN FD/Ethernet paths | 32-64+ GB LPDDR, 256 GB+ flash | ASIL D safety island/fallback; ASIL B(D) compute channels with FFI evidence | Conditional automated driving (L3) with handover and MRM inside ODD |

**Vendor examples (vendor claims, not product selections).** Qualcomm describes Snapdragon Ride Flex as a single SoC for cockpit, ADAS and AD with a dedicated ASIL-D safety island, safe hypervisor and multi-OS support ([Qualcomm Ride Flex](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality), accessed 2026-12-25). TI describes Jacinto 7 with an ASIL-B main domain and ASIL-D MCU island ([TI Jacinto 7 safety](https://www.ti.com/lit/po/sprad57/sprad57.pdf), accessed 2026-12-25). NXP positions a safety processor as an ASIL D redundant evaluator for ADAS compute decisions ([NXP ADAS safety block diagram](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf), accessed 2026-12-25). NVIDIA DRIVE OS documentation covers Functional Safety Island (FSI) and safety services on DRIVE AGX platforms ([NVIDIA DRIVE OS FSI guide](https://developer.nvidia.com/docs/drive/drive-os/7.2.5/public/drive-os-migration-guide/fsissp_changes.html), [NVIDIA DRIVE](https://developer.nvidia.com/drive), accessed 2026-12-25). QNX OS for Safety and QNX Hypervisor for Safety are vendor examples of certified safety OS/hypervisor components ([QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety), accessed 2026-12-25).

**Power supply, wake sources and transceivers**

- **KL30 (permanent) and KL15 (ignition/run):** the ECU is battery-fed for wake/standby and logging functions; KL15 and network wake indicate run state. Supply behaviour follows ISO 16750-2:2023 functional classes (nominal 12 V; operating window 9-16 V, illustrative) with defined undervoltage/brown-out behaviour ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25; [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md) `REQ-BODY-SYS-006`/`-007` baseline).
- **Wake sources:** CAN FD wake/partial networking (ISO 11898-2), Automotive Ethernet wake (where supported), KL15, local wake/ignition line, diagnostics/OTA activation while parked, and an internal timer for parked monitoring/OTA scheduling (engineering assumption).
- **Transceivers and links:** Automotive Ethernet PHY/MAC for 1000BASE-T1/multi-GB backbone and sensor links; CAN FD transceivers (CAN FD data phase 2-5 Mbit/s typical, payload up to 64 bytes; ISO 11898-1/2) to chassis/VCU/body; camera serial links (MIPI CSI-2 or GMSL/coax, vendor- and design-specific) with deserialisers; private links for DMS camera and IR driver; optional LIN/private connection to a parking ECU for ultrasonic sensors ([gateways and networks](../../book/01-vehicle-ee-architecture/gateways-and-networks.md), [MIPI CSI-2](https://www.mipi.org/specifications/csi-2), accessed 2026-12-25).
- **Low-power modes:** Run, Standby (network wake enabled, sensors/SoC power-gated), Sleep (safety island/watchdog and wake logic only; lowest current), and a safe-stop/fault state. The safety island remains powered to supervise wake/self-test and watchdog behaviour in Standby/Sleep (engineering assumption).

## 3. Inputs, Outputs, and Network Interfaces

Interface IDs point to the owning SWC page; signal-level definitions are in the SWC port tables.

| Interface | Type | Signals / Services | Counterpart | Notes |
|---|---|---|---|---|
| Camera links | Point-to-point serial (GMSL/coax or MIPI CSI-2) | Camera frame sets, capture timestamps, exposure metadata, integrity status (IF-ADAS-PERCEPT-001) | Front/surround/ rear camera modules | 10-30 fps per camera (illustrative); timeout 100 ms; deserialiser/ISP health monitored; time sync via gPTP/hardware trigger |
| DMS camera link | Private MIPI CSI-2/GMSL + IR driver link | NIR DMS frames (IF-ADAS-DMS-001), IR illumination setpoint/current feedback (IF-ADAS-DMS-002) | In-cabin DMS camera and IR LED driver | 30-60 fps (illustrative); IR current/duty limited; raw frames never leave the SWC |
| Radar interface | CAN FD (object/status) or Automotive Ethernet (raw/object) | Radar detection sets with timestamp/validity (IF-ADAS-PERCEPT-002) | Front/corner radar ECUs | 20 ms cycle (illustrative); E2E on CAN FD; timeout 60 ms |
| LiDAR interface | 1000BASE-T1 Automotive Ethernet | Point clouds with capture timestamp (IF-ADAS-PERCEPT-003) | LiDAR sensors | 10-20 Hz (illustrative); UDP/TSN transport; gPTP timestamps; timeout 150 ms |
| Ultrasonic interface | CAN FD or private/LIN via parking ECU | Ultrasonic ranges/echo confidence (IF-ADAS-PERCEPT-004) | Parking ECU / ultrasonic sensors | 20-50 ms (illustrative); timeout 150 ms; close-range and parking use |
| Automotive Ethernet backbone | 1000BASE-T1 / multi-GB IEEE 802.3 TSN-capable link | SOME/IP services (vehicle state, body status, HMI, diagnostics, map/time), DDS where used, DoIP, gPTP time sync; OBD/OTA/route to gateway | Central gateway, zonal controllers, cockpit/CDC, connectivity, plant/OTA backend via gateway | E2E/authentication where required; standardised service/PDU whitelist enforced by SWC-ADAS-VIF firewall/FFI; gPTP per IEEE 802.1AS ([gateways and networks](../../book/01-vehicle-ee-architecture/gateways-and-networks.md)) |
| CAN FD vehicle bus(es) | CAN FD (ISO 11898-1/2) | Wheel speeds, yaw rate, steering angle, brake pressure/status, driver brake/steer input, gear, actuator availability/limits (IF-ADAS-VIF-003); E2E-protected motion requests: brake/decel, steering, torque, gear/park (IF-ADAS-VIF-005); body requests: warning/telltale, hazard, cleaning/heating (IF-ADAS-VIF-006) | ESC, EPS, brake-by-wire, VCU/inverter, BCM/body, gateway | 10 ms RX / 20 ms TX cycles (illustrative); E2E per AUTOSAR E2E; timeouts 30 ms; actuator firewall on safety island |
| HMI / cockpit interface | Automotive Ethernet SOME/IP and/or CAN FD | Feature status, warning/takeover requests, driver-state summary, telltale requests (IF-ADAS-PLAN-008, IF-ADAS-DMS-005 via VIF) | Cockpit domain controller, cluster, HUD, body telltale path | HMI renders warnings; ADAS does not render displays; default on invalid = feature unavailable/warning request |
| Time synchronisation | IEEE 802.1AS/gPTP + AUTOSAR Time Synchronization | Time base status, offset/drift, grandmaster ID (IF-ADAS-PERCEPT-005); distributed to sensor/driver/DMS/planner | Ethernet backbone, gateway/TSN master, platform Time Sync | Sync interval 125 ms (illustrative gPTP default); time-sync loss invalidates fusion after timeout (150 ms illustrative) |
| Diagnostics | DoIP over Ethernet (ISO 13400-2) and/or UDS over CAN FD (ISO-TP ISO 15765-2) | UDS services 0x10/0x11/0x14/0x19/0x22/0x27/0x29/0x2E/0x31/0x34-0x37/0x3E/0x85 (IF-ADAS-VIF-008) | Diagnostic tester via gateway/DoIP edge | Authenticated access for routines/writes/flashing; secure debug locked in series life |
| Power and wake | Hardwired KL30/KL15, wake lines, PMIC/error-pin signals | Supply voltage, ignition/wake, reset/watchdog/error signals (internal) | Power distribution, BCM/zone controller, PMIC/SBC | Undervoltage inhibits actuation; startup/self-test before feature readiness (see [working-concept.md](working-concept.md)) |

## 4. Software Architecture Overview

**Runtime split.** ECU-ADAS-DC is a heterogeneous mixed-criticality controller:

- **Compute SoC** runs a hypervisor (for example QNX Hypervisor for Safety or a vendor safety hypervisor; illustrative) that isolates a **Safety VM** from a **Rich VM** (Linux, QM). The Safety VM runs Adaptive AUTOSAR on a certified POSIX OS (for example QNX OS for Safety or a safety-certified Linux configuration, illustrative) and hosts SWC-ADAS-PERCEPT, SWC-ADAS-PLAN and SWC-ADAS-DMS. Adaptive AUTOSAR supplies `ara::com` service communication (SOME/IP/DDS), Execution Management, State Management, Platform Health Management, Time Synchronization, Diagnostic Management, UCM and IAM ([AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), [AP Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), accessed 2026-12-25). AUTOSAR states that the Adaptive Platform is not a complete safe solution by itself and that using it does not imply ISO 26262-10 compliance ([AUTOSAR Safety Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf), accessed 2026-12-25); the safety case therefore relies on the partitioned architecture and independent safety island.
- **Rich VM (Linux, QM)** hosts non-safety functions: logging/telemetry packaging after sign-off, visualization/tooling, OTA staging client, fleet-data buffering and optional development services. It has no direct path to CAN FD/Ethernet actuator interfaces or safety-VM memory; hypervisor isolation and the VIF firewall enforce FFI.
- **Safety island MCU** runs AUTOSAR Classic Platform on a lockstep MCU (illustrative) and hosts SWC-ADAS-VIF plus the independent safety monitor, fallback/MRM sequence and watchdog/PMIC supervision. It connects to CAN FD transceivers and the vehicle Ethernet switch/MAC (or gateway link) and has its own clock/reset/power domain.
- **HSM/security module** provides secure boot, key storage and crypto services for Adaptive and Classic partitions; debug is locked in series life.

**Application SWCs**

- [SWC-ADAS-PERCEPT](swcs/SWC-ADAS-PERCEPT.md) - sensor ingestion, time alignment, detection/tracking/fusion (Kalman illustrative), sensor health, degradation and SOTIF triggering-condition reporting.
- [SWC-ADAS-PLAN](swcs/SWC-ADAS-PLAN.md) - behaviour planning, trajectory/motion-request generation, dynamics constraints, safety guard, ODD/driver-state supervision, monitor handshake.
- [SWC-ADAS-VIF](swcs/SWC-ADAS-VIF.md) - vehicle signals over CAN FD/SOME/IP, request arbitration, actuator firewall, body/BCM interface, gateway/FFI, diagnostics endpoint (safety island, Classic AUTOSAR).
- [SWC-ADAS-DMS](swcs/SWC-ADAS-DMS.md) - NIR camera/IR illumination, gaze/head pose/fatigue/distraction classification, privacy and fallback.

**Safety-island functions not counted as application SWCs in this folder:** independent safety monitor (request plausibility/envelope check, release token), fallback/MRM sequencing, watchdog/PMIC supervision and vehicle-bus firewall enforcement (co-designed with SWC-ADAS-VIF).

**Scheduling (illustrative).** Safety island: 10 ms CAN FD/E2E and monitor handshake task, 20 ms request validation/forwarding; compute SoC: 50 ms perception/fusion and planning cycles (20 Hz), 10 ms vehicle-feedback/ego-motion handling, 100 ms driver-state output (10 Hz), event-driven diagnostics/logging at lower priority. WCET budgets and the end-to-end latency chain are in [architecture.md](architecture.md) and [working-concept.md](working-concept.md).

```mermaid
flowchart TD
    subgraph SENS["Sensors and private links"]
        CAM["Cameras and DMS IR camera"]
        RAD["Radar sensors"]
        LID["LiDAR sensors"]
        USS["Ultrasonic via parking ECU"]
    end

    subgraph ADCU["ECU-ADAS-DC"]
        HSM["HSM - secure boot, keys, crypto"]
        subgraph SOC["Compute SoC - CPU GPU NPU ISP"]
            HYP["Hypervisor - spatial and temporal isolation"]
            subgraph VMS["Safety VM - QNX or certified POSIX with Adaptive AUTOSAR"]
                PER["SWC-ADAS-PERCEPT"]
                PLAN["SWC-ADAS-PLAN"]
                DMS["SWC-ADAS-DMS"]
            end
            subgraph VML["Rich VM - Linux QM"]
                LOG["Logging and visualization"]
                OTA["Update staging and tooling"]
            end
            HYP --> VMS
            HYP --> VML
            PER -->|"FusedEnvironmentModel"| PLAN
            DMS -->|"DriverState"| PLAN
        end
        subgraph SI["Safety island MCU - lockstep - AUTOSAR Classic"]
            MON["Independent safety monitor and fallback"]
            VIF["SWC-ADAS-VIF"]
            MON -->|"SafetyRelease"| VIF
        end
    end

    subgraph VNET["Vehicle network and users"]
        ETH["Gigabit Ethernet backbone - SOME/IP DDS gPTP"]
        CAN["CAN FD - chassis VCU BCM"]
        HMI["Cockpit HMI and telltales"]
        DIAG["Diagnostic tester via DoIP"]
    end

    CAM --> PER
    CAM --> DMS
    RAD --> PER
    LID --> PER
    USS --> PER
    PLAN -->|"MotionRequest"| MON
    MON -->|"approved request"| VIF
    VIF <-->|"E2E frames"| CAN
    VIF <-->|"SOME/IP services"| ETH
    ETH --> PER
    ETH --> DMS
    VIF --> HMI
    DIAG --> ETH
```

The detailed software/hardware block diagram, sensor-fusion block diagram, perception pipeline sequence and safety architecture are in [architecture.md](architecture.md); the mode state machine, startup/shutdown sequence, power budget and degradation concept are in [working-concept.md](working-concept.md).

## 5. Power Modes, Startup, and Shutdown

| Mode | Entry condition | Behaviour | Exit / wake |
|---|---|---|---|
| OFF | KL30 removed | No function | KL30 applied |
| SLEEP | Power mode OFF after shutdown; no wake source | Safety island/MCU in low-power standby with wake logic; compute SoC and sensors power-gated; CAN/Ethernet wake enabled; quiescent current target 2-10 mA at 12 V (illustrative) | CAN FD wake, Ethernet wake, KL15, door/local wake, diagnostic/OTA activation, timer |
| WAKE / SELF-TEST | Valid wake detected | PMIC rails sequenced; safety island boots and runs BIST/RAM/ROM/clock checks; HSM secure boot and hypervisor start; Adaptive Platform starts in order; sensors/config loaded; calibration validated | Self-test pass and configuration valid -> STANDBY/READY; failure -> FAULT |
| STANDBY | ECU initialised; no feature active | Vehicle signals acquired; perception sensors initialised/health-checked; time sync acquired; no motion request; DMS may monitor if configured | Driver engages feature and ODD valid -> ACTIVE; power mode ends -> SLEEP |
| ACTIVE | Feature engaged and safety chain healthy | Perception/fusion, planning, DMS and VIF active; approved motion requests forwarded; driver warnings active; diagnostics/logging available | Feature disengaged -> STANDBY; degradation -> DEGRADED; critical fault/ODD exit -> SAFE_STOP or FAULT |
| DEGRADED | Sensor degradation, SOTIF trigger, DMS unavailable, thermal limit or reduced ODD | Reduced feature set/speed; QM workloads shed first; driver warned; motion requests limited or withdrawn per policy; recovery with hysteresis | Conditions recover -> ACTIVE; no recovery or critical fault -> SAFE_STOP/FAULT |
| SAFE_STOP / MRM | ODD exit without takeover, critical fault, approval lost, driver unresponsive | Safety island executes handover/MRM to controlled stop via VIF/chassis/body (hazard lamps); ADAS feature requests withdrawn or replaced by fallback request; driver informed | Vehicle standstill and fault cleared -> STANDBY; service required -> FAULT |
| FAULT | Unrecoverable self-test/monitor/security failure | No motion requests; safe default outputs; DTC/security event stored; chassis/driver retains authority | Reset/service -> WAKE/SELF-TEST |

- **Boot/startup targets (illustrative engineering assumptions):** safety-island boot and CAN FD communication ready within 200 ms of wake; hypervisor + Adaptive Platform and basic vehicle signals within 1 s; perception/planning feature-ready after sensor initialisation and self-test within 3-5 s; DMS ready within 2 s. Actual targets depend on OS/hypervisor boot, sensor startup and OEM requirements; UN R157 and OEM specifications define minimum availability expectations for automated functions where applicable ([UN R157 01 series](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf), accessed 2026-12-25).
- **Shutdown sequence:** on power mode end, PLAN withdraws motion requests and requires standstill; VIF outputs safe defaults; DTC/freeze-frame and required logs are persisted; sensor illumination (DMS IR) and high-power rails are switched off in order; Adaptive Platform/State Management shuts down processes; hypervisor and safety island enter standby; wake sources are armed. A failed orderly shutdown is detected by the safety island on next wake (engineering assumption).
- **Quiescent current and thermal:** sleep target 2-10 mA at 12 V (illustrative, to be reconciled with vehicle quiescent-current budget); active power 15-45 W (illustrative) with peak cooling/thermal throttling that sheds QM workloads and protects safety functions first; thermal limits and derating policy are in [working-concept.md](working-concept.md).

## 6. Safety and Security

### 6.1 Functional safety and SOTIF (illustrative baseline)

**Standards context.** ISO 26262:2018 defines the automotive functional-safety lifecycle: HARA assigns ASIL QM-A-D from severity, exposure and controllability; ISO 26262-9 covers ASIL decomposition, coexistence of elements and dependent failure analysis; ISO 26262-6 covers software-level methods and freedom from interference ([ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-25). ISO 21448:2022 addresses SOTIF hazards from functional insufficiencies and reasonably foreseeable misuse, for example perception/planning performance limits in fog, low sun, occlusion or unusual driver behavior ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-25). There is **no standard-mandated ASIL per ADAS feature**; all allocations in this folder are illustrative assumptions pending the vehicle HARA (see [ADAS domain README](../../book/02-domains/adas/README.md) section 5.1).

| Illustrative safety goal / scope | Illustrative ASIL | Decomposition / allocation in this ECU | Safe state / degradation |
|---|---|---|---|
| SG-ADAS-01: Avoid unintended longitudinal/lateral motion request or actuation beyond driver intent and vehicle envelope | D (illustrative) | Two independent elements: primary planning/request path in SWC-ADAS-PLAN (developed as ASIL B(D) leg on compute SoC safety partition) + independent safety-island monitor/actuator firewall and SWC-ADAS-VIF (ASIL B(D)/D leg). Together via ASIL B(D) + ASIL B(D) -> ASIL D decomposition **only if independence/DFA is demonstrated** (ISO 26262-9) | Withdraw motion request; zero-safe default; driver retains control; independent safety island blocks unapproved requests; for automated modes, controlled stop/MRM |
| SG-ADAS-02: Prevent loss of a required AEB deceleration request on a confirmed hazard | D (illustrative) | AEB planning in SWC-ADAS-PLAN + independent monitor/VIF actuator path + chassis actuator redundancy (out of ECU scope) | Safe state depends on vehicle concept: preserve braking request within chassis capability where available; otherwise warn driver and record fault; no unapproved braking command |
| SG-ADAS-03: Prevent false driver-attentive state / loss of driver warning when DMS is degraded or unavailable | B (illustrative; may rise if DMS gates an L3 takeover) | SWC-ADAS-DMS ASIL B classification/validity/fallback path + HMI/VIF warning path; PLAN restricts or escalates takeover/MRM | Output state unknown/unavailable; DMS-unavailable warning; driver warned; automated feature restricted or MRM |
| SG-ADAS-04: Prevent loss of perception integrity/sensor-health reporting that could leave planning with a stale or misleading model | B (illustrative) | SWC-ADAS-PERCEPT ASIL B output/health path; safety-island limits and PLAN validity checks reject stale/invalid data | Model marked invalid/unavailable; feature restriction/withdrawal; DTC; driver informed |

**Perception ASIL context.** Public examples summarised in the [ADAS domain README](../../book/02-domains/adas/README.md) show perception on high-performance SoCs commonly developed to QM-ASIL B (TI Jacinto 7 has an ASIL-B main domain and an ASIL-D MCU island; NXP positions an ASIL D safety processor as a redundant evaluator; AUTOSAR's safety overview analyses a highly automated driving scenario assumed ASIL D with 2 x ASIL B(D) redundancy) ([TI](https://www.ti.com/lit/po/sprad57/sprad57.pdf), [NXP](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf), [AUTOSAR safety overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf), accessed 2026-12-25, vendor/standard examples).

**ASIL decomposition and FFI notes (illustrative; not a compliance claim).**

- **Planning/vehicle path:** the example decomposition splits ASIL D into two independent ASIL B(D) elements: the planning/request path on the compute SoC and the independent safety-island monitor + VIF actuator firewall. Independence requires separate clock/reset/power domains, no shared writable memory bypassing the controlled request/release interface, independent monitoring of timing/heartbeat, and a dependent failure analysis (DFA). ISO 26262-9 requires the independence argument and resulting ASILs to be recorded rather than assumed ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-25). If independence cannot be shown, the elements must be developed to the higher ASIL or the decomposition reworked.
- **Perception/fusion output:** perception is commonly ASIL B (or QM with independent safety-island monitoring). Its functional insufficiencies (fog, glare, blockage, out-of-distribution objects, phantom targets) are primarily SOTIF concerns under ISO 21448 and AI safety under ISO/PAS 8800:2024 ([ISO/PAS 8800:2024](https://www.iso.org/standard/83303.html), accessed 2026-12-25), addressed through cross-modality plausibility, health/degradation flags, ODD restriction, validation and field monitoring. ASIL does not make an insufficient perception function sufficient.
- **Freedom from interference (FFI):** the hypervisor must isolate safety and QM VMs in memory, CPU time, interrupts and device access; the safety VM must not depend on Linux VM liveness; the safety island is independent of the SoC; safety-related communication uses E2E and the VIF firewall (AUTOSAR E2E, [E2E Protocol](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), accessed 2026-12-25). ISO 26262-6/9 and the repository's [hypervisor page](../../book/03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md) describe the coexistence/FFI argument; vendor certification or safety-island features alone are not a system safety case.
- **SOTIF/ASIL separation:** ISO 21448 covers hazards without a malfunction (functional insufficiency/misuse), while ISO 26262 covers faults; a complete argument needs both, plus security under ISO/SAE 21434. Field monitoring (disengagement, intervention, near-miss and SOTIF trigger flags) feeds back into the SOTIF argument ([ADAS domain README](../../book/02-domains/adas/README.md) section 5.1).

**Safety mechanisms:** lockstep safety island, PMIC/watchdog/error-pin supervision, ECC/parity where supported, hypervisor spatial/temporal partitioning, PHM deadline supervision, independent monitor approval/release handshake, actuator firewall, E2E on motion/vehicle frames, plausibility/range checks, driver override priority, watchdog-supervised startup self-test and safe default outputs. Fault reaction times are illustrative: safety-island monitor detection/reaction within 10-30 ms and motion request withdrawal within 50 ms (illustrative), derived from the end-to-end FTTI in [working-concept.md](working-concept.md).

### 6.2 Cybersecurity (ISO/SAE 21434, UNECE R155/R156)

- **Standards context:** ISO/SAE 21434:2021 defines cybersecurity risk-management requirements across concept, development, production, operation, maintenance and decommissioning ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25). UNECE R155 requires a certified Cybersecurity Management System and vehicle type approval with risk assessment against its Annex 5 threat catalogue; UNECE R156 requires a Software Update Management System, update authenticity/integrity, software identification and safe rollback/recovery ([UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), accessed 2026-12-25).
- **Attack surface (assumption/practice):** camera/radar/LiDAR/ultrasonic inputs (spoofing, blinding, phantom targets, replay, malicious frames), GNSS/V2X data from connectivity, SOME/IP and DDS services, OTA/update channel, diagnostic DoIP/UDS access, debug/test interfaces, model/map/calibration packages and the QM Linux guest (if compromised, it must not reach actuation).
- **Controls (illustrative):** HSM-based secure boot and measured launch chain; signed software/model/map/calibration packages with A/B slots and rollback; authenticated diagnostics (UDS 0x27/0x29) and vehicle-state gating; secure debug disabled in series life; E2E for random-fault detection plus SecOC/MAC or TLS/authentication for authenticity where required; default-deny FFI whitelist between SoC VMs and vehicle buses enforced by safety island/VIF; hypervisor isolation; rate limiting and intrusion detection/logging; sensor plausibility and cross-modality checks; privacy-preserving DMS (no raw imagery retention). AUTOSAR describes HSMs (often EVITA-based) as the industry baseline for secure boot/key storage/crypto ([AUTOSAR Security Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-25).
- **Security incident handling:** security events from PERCEPT/VIF/DMS are logged with timestamps/context to a protected log accessible via authenticated diagnostics and forwarded to the OEM CSMS/monitoring backend via the connectivity gateway; retention and privacy rules apply (engineering assumption; see ISO/SAE 21434 and R155).

## 7. Diagnostics and Update

**UDS services supported (illustrative; exact service set is OEM-specific).** UDS application layer per ISO 14229-1:2026 ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-25), transported over DoIP (ISO 13400-2:2025) on Ethernet and/or ISO-TP over CAN FD (ISO 15765-2) via the gateway ([ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [ISO 15765-2](https://www.iso.org/standard/66574.html), accessed 2026-12-25). Platform details: [UDS services](../../book/03-platform/diagnostics/uds-services.md), [DTC and DEM](../../book/03-platform/diagnostics/dtc-and-dem.md).

| SID | Service | Use in ECU-ADAS-DC |
|---|---|---|
| 0x10 | DiagnosticSessionControl | Default, extended, programming sessions; session timeout returns to default |
| 0x11 | ECUReset | Hard/key-off-on/soft reset per vehicle state; not permitted while driving for certain subfunctions as specified |
| 0x14 | ClearDiagnosticInformation | Clear ADAS DTCs after repair, subject to healing rules |
| 0x19 | ReadDTCInformation | Read sensor, perception, planning, VIF, safety-monitor, DMS, firewall and configuration DTCs with status/snapshot |
| 0x22 | ReadDataByIdentifier | Sensor health/counters, software/model/calibration/map versions, power/thermal state, actuator limits, FFI policy version, VIN/coding where applicable |
| 0x27 / 0x29 | SecurityAccess / Authentication | Unlock routines, coding, calibration and flashing; certificate/challenge-response authentication; attempt limit and timeout |
| 0x2E | WriteDataByIdentifier | Variant coding/configuration only after authentication and in safe vehicle state |
| 0x2F | InputOutputControlByIdentifier | Limited service actuator/channel override where permitted; time-limited and interlocked with vehicle state |
| 0x31 | RoutineControl | Camera/LiDAR/radar alignment and calibration, sensor self-test, blockage-counter reset, firewall/policy self-test, safety-monitor test, cleared after authenticated session |
| 0x34-0x37 | RequestDownload / TransferData / RequestTransferExit | Firmware/package download through update master/bootloader |
| 0x3E | TesterPresent | Session keep-alive |
| 0x28 / 0x85 | CommunicationControl / ControlDTCSetting | Diagnostic communication control and DTC suppression during test/EOL with safeguards |

**DTC classes (illustrative topics, not an exhaustive list):** sensor blocked/contaminated/calibration invalid; sensor timeout/E2E failure/time-sync loss; perception health/degradation/phantom or spoof anomaly; planning disengagement/deadline miss/rejected request/ODD exit; VIF bus-off/timeout/firewall violation/actuator rejection; safety-island watchdog/lockstep/approval mismatch; DMS camera blocked/IR fault/persistent face loss/config invalid; thermal/voltage faults; model/map/calibration version mismatch; update/rollback failure. DTC status bits, debounce, healing, freeze-frame contents and numbers are OEM-specific. Safety-island functional-safety diagnostics (lockstep, ECC, program-flow, watchdog, independent monitor) are separate from service DTCs even when they result in a stored fault.

**Update and configuration.** Packages are received via the OTA master/UCM or diagnostic flashing path; authenticity/integrity and version compatibility (software, perception/planning models, maps, calibration, safety-island firmware) are verified before activation. Updates activate only while safely parked with sufficient power and no active feature, use A/B slots or a recovery image, and roll back or restore the previous approved version on failure, per UN R156 and ISO 24089 ([UN R156 EUR-Lex 2021/388](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng), [ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-25). AUTOSAR Adaptive UCM/U-VCM provide the platform mechanisms for package installation, activation and rollback ([AUTOSAR UCM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), accessed 2026-12-25). Model, HD-map and calibration versions are pinned as an approved triple; a mismatch blocks feature activation ([ADAS domain README](../../book/02-domains/adas/README.md) section 5.4). Post-update self-tests include sensor calibration validation, safety-island firmware self-test, cryptographic signature check and functional regression on HIL/vehicle before re-enabling features; RXSWIN and software-version records are retained for type-approval-relevant software where required.

## 8. SWC Inventory and Traceability

| SWC | Runtime | Responsibility | Key Requirements | Linked domain requirements and files |
|---|---|---|---|---|
| [SWC-ADAS-PERCEPT](swcs/SWC-ADAS-PERCEPT.md) | Compute SoC safety VM (Adaptive AUTOSAR) | Sensor ingestion, time sync, detection/tracking/fusion, sensor health/degradation, SOTIF trigger reporting | REQ-ADAS-PERCEPT-001..012 (12), SCN-ADAS-PERCEPT-001..008 (8), UC-ADAS-PERCEPT-001..004, IF-ADAS-PERCEPT-001..009 | [ADAS domain](../../book/02-domains/adas/README.md) sections 3/5.1/5.2; ISO 21448; ISO/PAS 8800; ISO/SAE 21434; AUTOSAR E2E/Time Sync |
| [SWC-ADAS-PLAN](swcs/SWC-ADAS-PLAN.md) | Compute SoC safety VM (Adaptive AUTOSAR) | Behaviour/trajectory planning, ACC/LKA/AEB interfaces, dynamics limits, safety guard, ODD/driver-state supervision | REQ-ADAS-PLAN-001..012 (12), SCN-ADAS-PLAN-001..008 (8), UC-ADAS-PLAN-001..004, IF-ADAS-PLAN-001..011 | [ADAS domain](../../book/02-domains/adas/README.md) sections 3/5.1; [chassis](../../book/02-domains/chassis/README.md); [powertrain](../../book/02-domains/powertrain/README.md); ISO 26262-9; UN R157 |
| [SWC-ADAS-VIF](swcs/SWC-ADAS-VIF.md) | Safety island MCU (AUTOSAR Classic) | CAN FD/SOME/IP vehicle signals, arbitration, actuator firewall, body/BCM interface, gateway/FFI, platform diagnostics endpoint | REQ-ADAS-VIF-001..014 (14), SCN-ADAS-VIF-001..009 (9), UC-ADAS-VIF-001..004, IF-ADAS-VIF-001..009 | [ADAS domain](../../book/02-domains/adas/README.md) section 1.3/5.1/5.2; [chassis](../../book/02-domains/chassis/README.md); [powertrain](../../book/02-domains/powertrain/README.md); [body](../../book/02-domains/body/README.md) and `REQ-BODY-SYS-020/-021/-026/-028` in the [body catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md); ISO 11898-2; ISO 14229-1; UNECE R155 |
| [SWC-ADAS-DMS](swcs/SWC-ADAS-DMS.md) | Compute SoC safety VM (Adaptive AUTOSAR) | IR camera/illumination, gaze/head pose/fatigue/distraction, driver-state output, privacy, fallback | REQ-ADAS-DMS-001..012 (12), SCN-ADAS-DMS-001..008 (8), UC-ADAS-DMS-001..004, IF-ADAS-DMS-001..007 | [ADAS domain](../../book/02-domains/adas/README.md) sections 2/3/5.1; EU GSR 2019/2144; EU 2021/1341; GDPR; ISO 21448; ISO/SAE 21434 |

Totals for this folder: **50 requirements, 33 scenarios, 16 use cases and 36 interface definitions** across four SWCs. The consolidated requirement-to-source-to-scenario-to-test matrix, coverage summary and V-model bridge note are in [requirements-trace.md](requirements-trace.md).

**Domain linkage and V-model status.** The [ADAS domain README](../../book/02-domains/adas/README.md) currently defines requirement/scenario categories but has not allocated a `REQ-ADAS-*` block; this ECU folder allocates the SWC-specific blocks above and traces to the domain README, relevant domain READMEs and standards until an ADAS feature spec exists. No ADAS feature specification is present under `specs/NNN-*` as of 2026-12-25 (the repository contains body-domain features `001-walk-away-locking`, `002-auto-light-control` and `003-anti-pinch-window`); when one is created, map these SWC IDs into the feature-level `REQ`/`SYS`/`ARCH`/`MOD` chain and paired tests per [the playbook](../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md) and [V-model page](../../book/06-design/v-model-and-spec-kit.md). The central handbook trace is [book/04-requirements/traceability-matrix.md](../../book/04-requirements/traceability-matrix.md).

## 9. Open Questions

- **HARA and ASIL allocation:** no public vehicle HARA exists for this illustrative ECU. Which exact safety goals, ASILs and ASIL decomposition (ASIL B(D)+B(D) vs ASIL D(D) etc.) apply to planning, perception, VIF and DMS for each feature? What independence evidence (clock/reset/power, no shared memory, DFA) will assessors accept between the compute safety VM and the safety island?
- **L2 vs L3 scope:** does the target program require L3 automated driving with handover/MRM and redundant compute/actuation, or only L2 assistance? Variant and safety-island sizing depend on this decision.
- **DMS integrity for L3:** can camera-based DMS outputs be used for L3 handover readiness without becoming a single point of failure, and what ASIL/fallback (indirect sensing, driver availability monitoring) is required?
- **Perception performance and SOTIF acceptance:** which sensor set, algorithms, ODD and validation coverage (simulation, proving ground, fleet mileage, field-monitoring metrics) demonstrate acceptable residual SOTIF risk? How will ISO/PAS 8800 AI safety evidence be produced for learned perception/DMS models?
- **Timing budgets:** what measured WCET/jitter and hypervisor interference data support the illustrative 150 ms sense-to-actuate budget and 20-30 ms safety-island reaction assumptions on the selected SoC/OS combination?
- **Architecture split:** which functions stay in Adaptive AUTOSAR on the safety VM, which run in the QM Linux VM, and which move to Classic/Zonal ECUs? How is SOME/IP vs DDS selected for each service, and where is the gateway/TSN boundary enforced?
- **VIF/FFI policy ownership:** who owns and signs the FFI whitelist, and how are policy updates tested across chassis, powertrain, body and gateway changes? How are SecOC/authentication keys managed with the chassis/powertrain ECUs?
- **DMS privacy/regulatory specifics:** how are DDAW (EU 2021/1341) and ADDW performance, warning timing, driver-consent/notice, and "no biometric information" expectations verified for the target market? Are there additional markets with different DMS requirements?
- **Sensor cleaning/heating and power budget:** which sensor cleaning/heating loads are driven by body/zonal controllers, and does the 12 V system support ECU active/peak budgets and safe-stop energy reserve?
- **Supply chain and tooling:** which SoC/hypervisor/OS safety elements are available as SEooC with sufficient evidence, and how do supplier safety manuals and tool qualification fit the OEM safety case?

## 10. References and Reality Cross-Check

### Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| ADAS controllers use a heterogeneous high-performance SoC plus an independent safety island/MCU for mixed-criticality safety functions | Vendor examples: TI Jacinto 7 main domain ASIL-B and MCU island ASIL-D ([TI](https://www.ti.com/lit/po/sprad57/sprad57.pdf)); NXP ASIL D safety processor as redundant evaluator ([NXP](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf)); Qualcomm Ride Flex dedicated ASIL-D safety island ([Qualcomm](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality)); NVIDIA DRIVE OS Functional Safety Island ([NVIDIA](https://developer.nvidia.com/docs/drive/drive-os/7.2.5/public/drive-os-migration-guide/fsissp_changes.html)) | accessed 2026-12-25. Vendor claims; specific variant hardware/memory values are illustrative, not product specifications. |
| AUTOSAR Adaptive Platform runs on POSIX OSes, supports service-oriented communication, execution/health management and update management, and is not by itself a complete safety solution | [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform); [AP Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf); [AUTOSAR Safety Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf) | accessed 2026-12-25. Standard documents; the safety-limitation statement is AUTOSAR's own. |
| Classic AUTOSAR on a lockstep safety MCU is used for deterministic vehicle interface and safety supervision | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/); TI/NXP examples above; Qualcomm safety-island description; [chassis domain README](../../book/02-domains/chassis/README.md) platform split | accessed 2026-12-25. Platform split pattern from public vendor architectures; exact allocation is a design choice. |
| Hypervisor isolation and certification claims alone do not prove a system safety case | QNX describes QNX OS for Safety 8.0 as certified to ISO 26262 ASIL D and QNX Hypervisor for Safety as pre-certified ASIL D ([QNX](https://blackberry.qnx.com/en/products/safety-certified/qnx-os-for-safety)); Qualcomm describes mixed-criticality QM/ASIL-B/ASIL-D guests under a safe hypervisor ([Qualcomm](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality)); ISO 26262-9 requires coexistence/independence analysis ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html)) | accessed 2026-12-25. Vendor certification/feature claims; the item-level FFI and safety case remain with the integrator. |
| ISO 26262 requires HARA-based ASIL assignment and ISO 26262-9 covers ASIL decomposition and coexistence; ISO 21448 covers SOTIF | [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 21448:2022](https://www.iso.org/standard/77490.html), [ISO/PAS 8800:2024](https://www.iso.org/standard/83303.html) | accessed 2026-12-25. Normative standards; all ASIL/safety-goal entries in this folder are illustrative assumptions pending the vehicle HARA. |
| ADAS-ECU security must be managed under ISO/SAE 21434 and UNECE R155/R156 | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089:2023](https://www.iso.org/standard/77796.html) | accessed 2026-12-25. Normative; specific controls in this page are engineering assumptions/practice. |
| Vehicle networks use CAN FD and Automotive Ethernet with SOME/IP, gPTP and UDS/DoIP; CAN FD is ISO 11898-1/2 and time sync can use IEEE 802.1AS | [ISO 11898-2:2026](https://www.iso.org/standard/90697.html); [IEEE 802.1AS](https://standards.ieee.org/ieee/802.1AS/7104/); [AUTOSAR SOME/IP PRS](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf); [AUTOSAR Time Sync Ethernet PRS](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf); [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 13400-2:2025](https://www.iso.org/standard/13400-2); [gateways and networks](../../book/01-vehicle-ee-architecture/gateways-and-networks.md) | accessed 2026-12-25. Normative/platform standards; cycle times, timeouts and latency targets are illustrative. |
| Camera-based driver monitoring is regulated in the EU for drowsiness/distraction warnings with privacy constraints | Regulation (EU) 2019/2144 Article 6 and recital 10 (DDAW/ADDW, no unnecessary retention, no biometric identification including facial recognition, immediate deletion after processing); Commission Delegated Regulation (EU) 2021/1341; GDPR ([EUR-Lex 2019/2144](https://eur-lex.europa.eu/eli/reg/2019/2144/oj/eng), [2021/1341](https://eur-lex.europa.eu/eli/reg_del/2021/1341/oj/eng), [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj)) | accessed 2026-12-25. Normative EU regulation; exact performance/test requirements and market applicability require the delegated act and OEM/type-approval review. |
| Phantom/sensor spoofing is a demonstrated ADAS attack class and needs cross-modality/plausibility mitigations | [Nassi et al., Phantom of the ADAS, ACM CCS 2020](https://dl.acm.org/doi/10.1145/3372297.3423359); [ADAS domain README](../../book/02-domains/adas/README.md) section 5.2 | accessed 2026-12-25. Peer-reviewed research demonstration from 2020; production systems have evolved, but cross-checks/logging remain relevant. |
| A mix of ASIL B perception/fusion and ASIL D planning/safety-island monitoring is common public practice but not a standard rule | [ADAS domain README](../../book/02-domains/adas/README.md) section 5.1; [AUTOSAR Safety Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf); [TI](https://www.ti.com/lit/po/sprad57/sprad57.pdf); [NXP](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf) | accessed 2026-12-25. Public examples and vendor practice; apply only after HARA/DFA. |

### References

1. [ADAS/AD domain README](../../book/02-domains/adas/README.md), [chassis domain README](../../book/02-domains/chassis/README.md), [powertrain domain README](../../book/02-domains/powertrain/README.md), [body domain README](../../book/02-domains/body/README.md), [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [connectivity domain README](../../book/02-domains/connectivity/README.md), [infotainment domain README](../../book/02-domains/infotainment/README.md) (accessed 2026-12-25).
2. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-8:2018](https://www.iso.org/standard/68390.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-25).
3. [ISO 21448:2022 - Safety of the intended functionality](https://www.iso.org/standard/77490.html) and [ISO/PAS 8800:2024 - Safety and artificial intelligence](https://www.iso.org/standard/83303.html) (accessed 2026-12-25).
4. [ISO/SAE 21434:2021 - Cybersecurity engineering](https://www.iso.org/standard/70918.html) and [ISO 24089:2023 - Software update engineering](https://www.iso.org/standard/77796.html) (accessed 2026-12-25).
5. [UNECE R155 - Cyber security and CSMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE R156 - Software update and SUMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), [UN R156 EUR-Lex 2021/388](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng) (accessed 2026-12-25).
6. [ISO 14229-1:2026 - UDS application layer](https://www.iso.org/standard/87962.html), [ISO 13400-2:2025 - DoIP](https://www.iso.org/standard/13400-2), [ISO 15765-2:2016 - DoCAN transport](https://www.iso.org/standard/66574.html), [ISO 11898-2:2026 - CAN physical layer](https://www.iso.org/standard/90697.html), [ISO 16750-2:2023 - Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-25).
7. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), [Classic Platform](https://www.autosar.org/standards/classic-platform/), [AP Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), [AP Safety Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf), [Security Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), [UCM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [Platform Health Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf), [Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf), [E2E Protocol R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), [SOME/IP Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), [Time Sync over Ethernet R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf) (accessed 2026-12-25).
8. [IEEE 802.1AS - Time-Sensitive Networking timing](https://standards.ieee.org/ieee/802.1AS/7104/) and [IEEE 1588 - Precision Time Protocol](https://standards.ieee.org/ieee/1588/6825/) (accessed 2026-12-25).
9. [MIPI CSI-2 specification](https://www.mipi.org/specifications/csi-2) (accessed 2026-12-25).
10. [SAE J3016_202609 - Driving automation taxonomy](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles), [UN R157 01 series (ALKS) PDF](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf) (accessed 2026-12-25).
11. [Regulation (EU) 2019/2144 (GSR)](https://eur-lex.europa.eu/eli/reg/2019/2144/oj/eng), [Commission Delegated Regulation (EU) 2021/1341 (DDAW)](https://eur-lex.europa.eu/eli/reg_del/2021/1341/oj/eng), [Regulation (EU) 2016/679 (GDPR)](https://eur-lex.europa.eu/eli/reg/2016/679/oj) (accessed 2026-12-25).
12. [NVIDIA - In-Vehicle Computing](https://www.nvidia.com/en-us/solutions/autonomous-vehicles/in-vehicle-computing), [NVIDIA DRIVE](https://developer.nvidia.com/drive), [NVIDIA DRIVE OS FSI guide](https://developer.nvidia.com/docs/drive/drive-os/7.2.5/public/drive-os-migration-guide/fsissp_changes.html) (accessed 2026-12-25).
13. [Qualcomm - Snapdragon Ride](https://www.qualcomm.com/automotive/solutions/snapdragon-ride), [Snapdragon Ride Flex announcement](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality), [Snapdragon Ride whitepaper](https://www.qualcomm.com/content/dam/qcomm-martech/dm-assets/documents/Snapdragon-Ride-GLOBAL-whitepaper.pdf) (accessed 2026-12-25).
14. [QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety) and [QNX OS for Safety](https://blackberry.qnx.com/en/products/safety-certified/qnx-os-for-safety) (accessed 2026-12-25).
15. [TI - Jacinto 7 safety overview](https://www.ti.com/lit/po/sprad57/sprad57.pdf) and [NXP - ADAS Domain Controller safety processor block diagram](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf) (accessed 2026-12-25).
16. [TUV SUD - SOTIF whitepaper](https://www.tuvsud.com/-/jssmedia/global/pdf-files/whitepaper-report-e-books/tuvsud-sotif.pdf) and [Nassi et al., Phantom of the ADAS (ACM CCS 2020)](https://dl.acm.org/doi/10.1145/3372297.3423359) (accessed 2026-12-25).
17. Repository pages: [architecture.md](architecture.md), [working-concept.md](working-concept.md), [requirements-trace.md](requirements-trace.md), [SWC-ADAS-PERCEPT](swcs/SWC-ADAS-PERCEPT.md), [SWC-ADAS-PLAN](swcs/SWC-ADAS-PLAN.md), [SWC-ADAS-VIF](swcs/SWC-ADAS-VIF.md), [SWC-ADAS-DMS](swcs/SWC-ADAS-DMS.md); [HPC](../../book/03-platform/hpc/README.md), [OS and hypervisor](../../book/03-platform/os-and-hypervisor/README.md), [hypervisor and mixed criticality](../../book/03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md), [middleware](../../book/03-platform/middleware/README.md), [diagnostics](../../book/03-platform/diagnostics/README.md), [UDS services](../../book/03-platform/diagnostics/uds-services.md), [DTC and DEM](../../book/03-platform/diagnostics/dtc-and-dem.md), [E/E architecture](../../book/01-vehicle-ee-architecture/README.md), [gateways and networks](../../book/01-vehicle-ee-architecture/gateways-and-networks.md), [ISO 26262 roadmap](../../book/08-standards/iso-26262-roadmap.md), [traceability matrix](../../book/04-requirements/traceability-matrix.md), [V-model page](../../book/06-design/v-model-and-spec-kit.md), [playbook](../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md) (accessed 2026-12-25).
