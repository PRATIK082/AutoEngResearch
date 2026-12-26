# ECU-ADAS-DC Working Concept

**ECU ID:** ECU-ADAS-DC  
**Scope:** Operating modes, power/thermal budget, pin and interface allocation, startup/shutdown timing, degradation and safe-stop concept, SOTIF/ASIL working notes, cybersecurity and diagnostic/update concept.  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

This page is the working concept for [ECU-ADAS-DC](README.md). Requirements and IDs are owned by the SWC pages ([SWC-ADAS-PERCEPT](swcs/SWC-ADAS-PERCEPT.md), [SWC-ADAS-PLAN](swcs/SWC-ADAS-PLAN.md), [SWC-ADAS-VIF](swcs/SWC-ADAS-VIF.md), [SWC-ADAS-DMS](swcs/SWC-ADAS-DMS.md)); architecture and timing are in [architecture.md](architecture.md); trace is in [requirements-trace.md](requirements-trace.md). All numeric values are **illustrative engineering assumptions** unless a source is cited; all ASIL allocations are illustrative pending the vehicle HARA.

## 1. Scope and Design Inputs

**Design inputs**

- Vehicle scope: L0-L3 ADAS/AD features (AEB, ACC, LKA, parking, DMS warnings, optional L3 automated driving inside an ODD) as described in the [ADAS domain README](../../book/02-domains/adas/README.md) and bounded by SAE J3016 levels ([SAE J3016_202609](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles), accessed 2026-12-25).
- Interfaces: chassis (ESC/EPS/brake-by-wire), powertrain (VCU/inverter), body/BCM (door/open state, power mode, lamps, cleaning/heating), cockpit HMI, connectivity/GNSS/V2X, gateway/Ethernet backbone, diagnostic tester. Domain boundaries are in [chassis](../../book/02-domains/chassis/README.md), [powertrain](../../book/02-domains/powertrain/README.md), [body](../../book/02-domains/body/README.md), [infotainment](../../book/02-domains/infotainment/README.md) and [connectivity](../../book/02-domains/connectivity/README.md) READMEs.
- Safety: illustrative safety goals SG-ADAS-01..04 with ASIL B/D decomposition and FFI between compute SoC and safety island (ISO 26262-3/6/9; see [architecture.md](architecture.md) section 4).
- SOTIF: ISO 21448:2022 and ISO/PAS 8800:2024 analysis for perception/planning/DMS performance limitations; cybersecurity: ISO/SAE 21434:2021 and UNECE R155/R156 ([ISO 21448](https://www.iso.org/standard/77490.html), [ISO 26262-3](https://www.iso.org/standard/68385.html), [ISO/SAE 21434](https://www.iso.org/standard/70918.html), accessed 2026-12-25).
- Electrical/thermal: 12 V automotive supply (KL30/KL15), ISO 16750-2 functional classes, ambient/cabin/trunk thermal environment, EMC type-approval context (UNECE R10) ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25; [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md) `REQ-BODY-SYS-006..011` baseline).
- Platform: high-performance SoC + hypervisor + Adaptive AUTOSAR + Classic AUTOSAR safety island + HSM (see [architecture.md](architecture.md), [README.md](README.md)).

## 2. Operating Modes and ECU State Machine

The ECU-level mode state machine coordinates power, feature readiness and safe degradation. It is a superordinate view: each SWC has its own finer-grained state machine on its own page. Transitions are debounced and timed out; exact thresholds are illustrative and must be derived from HARA/FTTI and OEM requirements.

```mermaid
stateDiagram-v2
    [*] --> Off
    Off --> Sleep: KL30 applied
    Sleep --> SelfTest: validated wake event
    SelfTest --> Ready: self-test pass and configuration valid
    SelfTest --> Fault: self-test fail or configuration invalid
    Ready --> Active: feature engaged and ODD valid
    Active --> Degraded: sensor or thermal or driver state limit
    Degraded --> Active: conditions recover with hysteresis
    Active --> SafeStop: critical fault or ODD exit without response
    Degraded --> SafeStop: no recovery or driver unresponsive
    Active --> Ready: feature disengaged
    Degraded --> Ready: feature disengaged
    SafeStop --> Ready: standstill reached and fault cleared
    Ready --> Sleep: ignition off and shutdown complete
    Fault --> Sleep: service reset
    Sleep --> Off: KL30 removed
```

| State | Meaning | Entry conditions | Exit conditions / timers |
|---|---|---|---|
| Off | No supply; ECU unpowered | KL30 removed | KL30 applied -> Sleep |
| Sleep | Safety island/MCU in low-power standby; wake logic armed; SoC, sensors, deserialisers power-gated | Orderly shutdown complete or initial power-up | Validated wake event (CAN FD wake, Ethernet wake, KL15, door/local wake, diagnostic/OTA activation, timer) -> SelfTest |
| SelfTest | PMIC rails up; safety-island BIST, HSM secure boot, hypervisor + Adaptive Platform startup, sensor init, calibration/policy validation | Wake validated; supply in operating range (9-16 V, illustrative) | Self-test and configuration pass -> Ready; failure or invalid calibration/policy -> Fault; boot timeout (illustrative 5 s) -> Fault |
| Ready | ECU initialised/standby: signals acquired, sensors healthy, time sync valid, no motion request; DMS may be available | Self-test pass | Feature request + ODD + healthy safety chain -> Active; ignition/power mode end -> Sleep after shutdown; fault -> Fault |
| Active | Approved motion requests forwarded; perception/planning/DMS/VIF active; warnings available | Driver engages feature; ODD satisfied; monitor handshake active | Feature disengaged -> Ready; degradation -> Degraded; critical fault/ODD exit -> SafeStop; fatal fault -> Fault |
| Degraded | Reduced feature set/speed or driver warning; limited/withdrawn motion requests; QM workloads shed first | Sensor degradation/SOTIF trigger/DMS unavailable/thermal throttle/reduced ODD, debounced (illustrative 200-500 ms) | Conditions recover for recovery time with hysteresis (illustrative 1 s) -> Active; no recovery/driver unresponsive -> SafeStop; disengaged -> Ready |
| SafeStop | Safety island executes handover/MRM to controlled stop (hazard lamps via VIF/BCM); ADAS requests withdrawn or replaced by validated fallback request | Critical fault, ODD exit without takeover, approval lost, driver unresponsive after escalation | Standstill achieved and fault cleared -> Ready; service required -> Fault; power-down -> Sleep |
| Fault | No motion requests; safe defaults; DTC/security event stored; chassis/driver retains authority; recovery through reset/service | Self-test/calibration/policy failure, unrecoverable monitor/firewall/security fault | Service/reset -> SelfTest/Sleep; power-off -> Sleep -> Off |

**Debounce/timeout notes (illustrative).** Sensor health transitions use per-modality debounce (200-500 ms) and recovery hysteresis (1 s); time-sync loss declares perception fault after 150 ms; monitor release timeout is 30 ms; CAN FD signal timeouts are 30 ms; SOME/IP service timeout is 300 ms; DMS face-loss debounce is 500 ms -> Degraded and 2 s -> Unavailable. Feature activation is permitted only in Ready/Active with valid policy, calibration and safety-monitor handshake. No automatic re-engagement occurs after SafeStop, Fault, undervoltage, driver override or degraded-to-Ready transitions; the driver must re-engage through a fresh activation sequence.

## 3. Power Budget and Thermal Concept

### 3.1 Power budget (illustrative engineering assumptions)

| Load | Active (W) | Peak (W) | Sleep/Standby | Notes |
|---|---|---|---|---|
| Compute SoC (CPU, GPU, NPU, ISP, memory) | 8-25 | 35 | Power-gated; retention domain < 0.1 W if fitted | Largest variable load; depends on SoC process/node and workload; QM load shed first under thermal/power pressure |
| LPDDR and flash | 1-3 | 4 | Power-gated | Memory refresh/retention policy |
| Safety island MCU + watchdog/PMIC | 0.5-1.5 | 2 | 5-20 mW class (illustrative) | Always powered in Sleep to supervise wake and watchdog |
| HSM/security | 0.2-1 | 1 | Low-power/tamper monitoring | Secure boot active at wake; key/crypto services on demand |
| Ethernet PHY/switch + CAN FD transceivers | 0.5-2 | 2.5 | Wake-capable low-power mode (illustrative) | Partial networking/selective wake on CAN FD; Ethernet wake where supported |
| Sensor deserialisers and DMS IR illuminator (ECU-side) | 1-3 | 5 | Off in Sleep | IR illuminator pulsed, current/duty limited; camera modules may have separate supply |
| **ECU total** | **15-45** | **~60** | **2-10 mA at 12 V (24-120 mW)** | Targets must be reconciled with vehicle quiescent-current budget (body baseline `REQ-BODY-SYS-005`) and thermal design; not measured data |

- **Supply behaviour:** nominal 12 V, operating window 9-16 V (ISO 16750-2:2023 code C illustrative), with defined behaviour for cold crank, voltage drop, load dump and reverse polarity; low-voltage inhibit thresholds and hysteresis are calibrated in the PMIC/safety island and must be validated against OEM requirements ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25; [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md) `REQ-BODY-SYS-006..009` baseline).
- **Power modes:** see section 2; Sleep keeps only wake logic, safety-island standby and tamper/low-power monitoring alive; feature functions are unavailable until SelfTest/Ready.
- **Power gating:** compute SoC and sensor rails are switched by PMIC under safety-island control; the safety island must be able to remove/restore SoC power and hold the vehicle interface in safe default if the SoC fails to boot or hangs (engineering assumption).

### 3.2 Thermal concept (illustrative)

- **Environment:** passenger-cabin/trunk-mounted controller ambient range -40 to +85 degC (illustrative; extended ranges possible for other mounting locations). SoC junction temperature, board NTCs, PMIC and safety-island temperature are monitored; board layout/heat spreader/thermal interface are project-specific (engineering assumption).
- **Thermal management policy:** warning threshold -> shed QM workloads (Linux VM logging/visualization/OTA staging throttled, then paused); high threshold -> reduce perception/planning compute load and restrict feature set (for example lower speed/disable non-critical functions), notify PLAN; critical threshold -> controlled feature withdrawal and SafeStop/MRM via safety island, then power reduction. Safety-island and watchdog functions are never throttled.
- **Evidence needed:** thermal simulation/measurement at worst-case ambient and peak ADAS workload, throttling transient tests, and verification that safety deadlines hold under throttled conditions; no numeric thermal limit is claimed here beyond illustrative thresholds.

## 4. Pin and Interface Allocation (Illustrative)

The exact pin/serialiser/PHY count depends on the selected SoC and vehicle variant. The table below gives the reference allocation used for architecture and verification planning.

| Interface group | Reference allocation (illustrative) | Purpose / notes |
|---|---|---|
| Camera serial links | 4-8 GMSL/coax or MIPI CSI-2 ports with deserialisers | Front main/narrow, surround, rear, optional side cameras; PoC power and link diagnostics; hardware trigger or gPTP timestamps |
| DMS camera + IR | 1 private CSI-2/GMSL camera port + 1 IR LED driver interface (PWM/current DAC, fault/feedback) | In-cabin NIR camera; raw frames stay in safety VM; eye-safety current/duty limits |
| Radar | 2-4 CAN FD channels or Ethernet ports | Front long-range + corner radars; object or raw data depending on sensor generation |
| LiDAR | 1-3 Automotive Ethernet ports (1000BASE-T1/multi-GB) | Point-cloud streams, gPTP time sync, diagnostics; optional heater/washer request via VIF to body |
| Ultrasonic | 1 CAN FD/private link to parking ECU | Up to 8-12 sensors behind parking ECU (illustrative; sensor count not fixed by this ECU) |
| Vehicle Ethernet | 2-4 Automotive Ethernet ports/switch ports (1000BASE-T1/multi-GB, TSN-capable) | Gateway/backbone, diagnostics/DoIP, HMI/cockpit, time sync; firewall/whitelist enforced |
| Vehicle CAN FD | 2-4 CAN FD controllers/transceivers | Chassis ESC/EPS/brake, VCU/powertrain, body/BCM, gateway; E2E-protected frames |
| Power/wake | KL30, KL31, KL15, wake inputs, PMIC control/error pin, watchdog | Supply monitoring, low-power modes, safe reset/power gating |
| Debug/production | Secured JTAG/SWD, UART/log (locked in series life), production test points | Secure boot/debug lock; authenticated service access; no raw DMS imagery |

## 5. Startup, Self-Test and Shutdown Sequence

```mermaid
sequenceDiagram
    autonumber
    participant PMIC as PMIC and power
    participant SI as Safety island Classic AUTOSAR
    participant HSM as HSM secure boot
    participant HV as Hypervisor and Safety VM
    participant SENS as Sensors and configuration
    participant V as SWC-ADAS-VIF
    PMIC->>SI: KL30 stable and validated wake event
    SI->>SI: ROM RAM clock and watchdog self test
    SI->>HSM: Verify boot images and keys
    HSM-->>SI: Verification result
    SI->>HV: Release hypervisor and Safety VM boot
    HV->>HV: Start Adaptive Platform PHM and time sync
    HV->>SENS: Initialise drivers load calibration and self test
    SENS-->>HV: Sensor health and calibration status
    HV->>V: Request feature readiness and monitor handshake
    V->>V: Check self test policy and vehicle inputs
    V-->>HV: Ready or Inhibit with reason
    Note over SI,V: On shutdown withdraw requests persist logs and enter sleep
```

**Startup stages and timing targets (illustrative)**

| Stage | Target | Notes |
|---|---|---|
| Wake validation and PMIC rail sequencing | <= 50 ms | Debounce/validation of wake source; supply in range check |
| Safety-island boot, BIST and HSM secure boot | <= 200 ms total to CAN FD ready | Lockstep/BIST/ECC checks; secure boot verification; CAN FD communication ready target |
| Hypervisor + Adaptive Platform + Safety VM startup | <= 1 s | Execution Management/State Management, PHM, Time Sync, diagnostics; Linux VM boots in parallel (QM) |
| Sensor initialisation, calibration/policy load, self-test | <= 3-5 s to feature-ready (typical; sensor-dependent) | Camera/LiDAR/radar init, gPTP sync acquisition, calibration/model/FFI policy validation; feature activation blocked until complete |
| DMS initialisation and self-test | <= 2 s | Camera/IR test, signed config/model check; DMS may remain unavailable while features not requiring it are usable as configured |

**Startup gating rules:** VIF stays Inhibit and forwards no motion request until safety-island self-test, FFI policy signature/version check, secure boot verification, valid vehicle inputs/release and calibration validity all pass. A failure at any gate transitions to Fault with DTC/security event; the safety island does not release actuation. Boot timeouts (illustrative 5 s for full feature-ready) trigger Fault and a DTC.

**Shutdown sequence**

1. Power mode end/ignition off requested; PLAN withdraws motion requests; if a feature is active, the vehicle must reach a safe standstill state before full shutdown (chassis/safety island may hold the safe state via fallback path).
2. VIF sets outputs to safe defaults and stops forwarding; body/HMI receives any required shutdown status.
3. DTC/freeze-frame, event data and required logs are persisted; non-volatile writes complete; no raw DMS imagery is stored.
4. DMS IR illumination and sensor rails are switched off; Adaptive processes shut down in order; hypervisor and SoC are powered down under safety-island/PMIC control.
5. Safety island enters Sleep and arms wake sources; unexpected reset/shutdown is detected on next wake and recorded.

## 6. End-to-End Timing and Scheduling Concept

The illustrative end-to-end sense-to-actuation budget (150 ms target), cyclic task budgets and supervision periods are defined in [architecture.md](architecture.md) section 7. Key points for the working concept:

- **Latency chain:** sensor capture/readout 10-30 ms -> ingest/alignment 5-10 ms -> detection/inference 20-40 ms -> fusion 5-10 ms -> planning + local guard 10-20 ms -> safety-island check/release 2-5 ms -> VIF/network 5-10 ms -> chassis actuator response 20-40 ms (illustrative; total range ~82-165 ms with a <= 150 ms target and margin). The fault-tolerant time interval (FTTI) and fault-detection/reaction time must be added and derived from HARA; these numbers are not a compliance claim.
- **Supervision:** PHM supervises perception/planning/DMS deadlines/checkpoints; the safety island supervises monitor handshake heartbeat, CAN FD timeouts, watchdog and PMIC; any missed deadline or missing approval results in no forwarded request (fail-safe default) and feature withdrawal/fallback.
- **Load shedding:** under compute overload/thermal throttling, QM Linux logging/visualization/OTA staging workloads are reduced or stopped before any safety-VM budget is affected; planning may degrade feature availability but must not miss safety deadlines. Worst-case timing must be measured under QM stress and thermal throttling.
- **Time synchronization:** gPTP/IEEE 802.1AS with AUTOSAR Time Synchronization; sync interval 125 ms (illustrative gPTP default); time-sync loss beyond 150 ms (illustrative) invalidates fusion and forces perception Fault; sensors with hardware timestamps are aligned to the controller time base.

## 7. Degradation, Fail-Operational and Fallback Concept

**Safe states (illustrative).**

- **L0-L2 assistance:** safe state = ADAS motion request withdrawn/zero-safe default; driver retains control; driver warning/telltale active where required; DTC stored. AEB requested braking is handled within chassis capability; loss of AEB availability is warned.
- **L3 automated driving (where fitted):** safe state = escalating takeover request to fallback-ready user; if no response within the configured escalation time, safety island executes a minimal-risk manoeuvre (MRM) to a controlled stop (for example in-lane stop with hazard lamps via VIF/BCM), within the ODD/regulatory concept (UN R157 context, [UN R157 01 series](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf), accessed 2026-12-25; [ADAS domain README](../../book/02-domains/adas/README.md) section 5.1).
- **Post-crash/power loss:** ADAS disengages, EDR/DSSAD data is preserved where applicable, outputs go to safe defaults; the safety island controls power-down; chassis/driver retains braking/steering authority as long as the vehicle systems allow.

```mermaid
flowchart TD
    F["Fault or ODD exit detected"] --> Q1{"Driver responsive and takeover possible?"}
    Q1 -->|"Yes"| TO["Issue escalating takeover request via HMI"]
    TO --> Q2{"Driver takes over within escalation time?"}
    Q2 -->|"Yes"| ST["Withdraw ADAS request and enter Ready"]
    Q2 -->|"No"| MRM["Safety island executes MRM to controlled stop"]
    Q1 -->|"No"| MRM
    MRM --> STOP["Controlled stop with hazard lamps via VIF and BCM"]
    STOP --> HOLD["Hold safe state until service or restart"]
```

**Failure and degradation matrix (illustrative)**

| Condition | Detection | Degraded behaviour | Safe state / recovery | Key requirements |
|---|---|---|---|---|
| Camera blocked/dazzled/fog | PERCEPT health, image quality, SOTIF monitor | Reduced ODD/confidence; remaining modalities continue; driver warned; restrict feature | Recover with hysteresis after quality valid; if no usable modality -> Fault/withdraw or MRM | REQ-ADAS-PERCEPT-005/006/007; REQ-ADAS-PLAN-007 |
| LiDAR/radar loss/timeout/E2E | PERCEPT timeout/E2E; VIF input supervision | Degrade to remaining modalities; long-range functions restricted or withdrawn | Recover after valid data for recovery time; persistent -> Fault/DTC | REQ-ADAS-PERCEPT-005/006/008; REQ-ADAS-VIF-001/007 |
| Time-sync loss | gPTP/time-sync quality and offset monitor | Perception Fault after 150 ms (illustrative); no valid fused model | Feature withdrawn; recover after sync valid + self-test | REQ-ADAS-PERCEPT-002/006 |
| DMS occlusion/IR fault/unavailable | DMS health, face/confidence monitor | `DriverState` degraded/unavailable; DMS-unavailable warning; L2 restriction or L3 takeover escalation | Recover when camera/IR and confidence valid; persistent -> Unavailable/DTC | REQ-ADAS-DMS-006/007/005 |
| Planner deadline miss / out-of-envelope request | PHM, PLAN guard, independent monitor | Request blocked/limited; zero-safe default; Fallback/withdrawal | Recover through reset/re-init; re-engagement required; DTC | REQ-ADAS-PLAN-005/006/010 |
| Missing/mismatched safety approval | Monitor/VIF release check, 30 ms timeout | No actuation request forwarded; HMI warning; fallback on safety island | Recover when handshake valid; repeated -> Fault | REQ-ADAS-PLAN-005/006; REQ-ADAS-VIF-005 |
| CAN FD/SOME/IP loss/E2E fault | VIF timeout/E2E/service discovery supervision | Inhibit; safe defaults; feedback invalid; driver warned | Recover after valid inputs for recovery time; DTC | REQ-ADAS-VIF-001/003/007/012 |
| Actuator fault/feedback invalid | Chassis/VCU status, VIF feedback plausibility | Request constrained/withdrawn; feature unavailable; chassis fallback/MRM as fitted | Persistent -> service; re-engagement only after valid feedback | REQ-ADAS-PLAN-006; REQ-ADAS-VIF-007/009 |
| Driver override / ESC intervention | VIF driver-input/ESC status; PLAN override | ADAS request cancelled/yielded within one cycle; driver in control | Fresh engagement required | REQ-ADAS-PLAN-008; REQ-ADAS-VIF-006 |
| Compute overload / thermal throttle | PHM deadline, thermal sensors, safety-island heartbeat | Shed QM loads first; restrict/degrade features; block late requests | Recover when within budget and temperature; persistent -> SafeStop/Fault | REQ-ADAS-PERCEPT-012; REQ-ADAS-PLAN-010; REQ-ADAS-DMS-011 |
| SoC/hypervisor hang or reset | Safety-island heartbeat/watchdog/error pin | No release; safe defaults; safety-island fallback/MRM continues; error branch may reset the VM/SoC | Restart VM/SoC; feature re-engagement required; persistent -> Fault | SG-ADAS-01/02; architecture section 4 |
| Low voltage / brown-out | PMIC voltage monitor, safety-island debounce | Inhibit actuation requests; safe defaults; ordered reset protection; no replay of old request | Recover after supply in range + self-test; DTC | REQ-ADAS-VIF-014; README section 5 |
| Firewall violation / sensor spoof / tamper | VIF firewall, PERCEPT plausibility, DMS tamper monitor | Block untrusted traffic/input; mark untrusted/degraded; log security event; restrict/withdraw feature | Fresh valid inputs/config and service as needed; persistent -> Fault | REQ-ADAS-VIF-010/011; REQ-ADAS-PERCEPT-009; REQ-ADAS-DMS-009 |

**Fail-operational vs fail-safe.** L2 assistance is fail-safe/degraded (driver fallback). L3 requires fail-operational capability long enough for handover or MRM inside the ODD; whether the ADAS ECU alone, chassis redundancy or a safety MCU provides that capability is a vehicle-level architectural decision. The safety island is the minimum independent element that can withdraw approval, run fallback/MRM signaling and keep the vehicle interface deterministic. The exact redundancy for braking/steering/power (dual SoC, redundant power supply, redundant network paths) is part of the L3 variant design and open questions.

## 8. ASIL Decomposition, FFI and Safety-Case Working Notes

The safety goals and illustrative decomposition are in [architecture.md](architecture.md) section 4 and [README.md](README.md) section 6. Working notes for the safety case:

- **SG-ADAS-01/02 decomposition:** the planning/request path (compute Safety VM) and the independent monitor + VIF actuator firewall (safety island) are treated as two ASIL B(D) legs of an ASIL D goal. This requires a dependent failure analysis (DFA) covering shared power supply, clock/temperature, sensors, vehicle network, software supply chain, common mode in E2E profiles and any shared code/data; no shared writable memory may bypass the controlled `MotionRequest`/`SafetyRelease` interface. If a common-cause failure cannot be excluded, the affected elements must be developed to a higher ASIL or redundancy added (ISO 26262-9). This is an illustrative option pending assessor confirmation, not a claim of compliance.
- **Perception/DMS ASIL B:** developed to ASIL B with E2E/validity/health outputs; their performance limitations are handled by SOTIF (ISO 21448) and AI safety (ISO/PAS 8800) processes, not by ASIL alone. Sensor/DMS failure modes and degraded states are deterministic and never report a false "valid/nominal/attentive" state.
- **FFI evidence:** hypervisor configuration and partitioning analysis; memory/device isolation tests; CPU/GPU/NPU bandwidth and latency interference tests with QM Linux stress; thermal throttling tests; dependent failure analysis for shared resources; watchdog/heartbeat fault injection; E2E residual error analysis per AUTOSAR E2E guidance; VIF firewall/whitelist testing. ISO 26262-6/9 and [hypervisor page](../../book/03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md) provide the method context.
- **Safety mechanisms and diagnostic coverage:** lockstep safety island, PMIC/watchdog/error pin, ECC/parity where supported, program-flow/clock monitoring on safety island, independent monitor plausibility/envelope checks, release token/sequence, heartbeat, E2E on motion/vehicle frames, timeouts, plausibility checks, driver-override priority, output safe defaults. Hardware/software metrics and diagnostic coverage values are not claimed here; they must be calculated for the selected hardware and software architecture.
- **Assumptions/limitations:** no public HARA, FMEDA, DFA or safety case exists for this illustrative ECU. The repository safety goals, ASIL values, fault reaction times and decomposition are planning assumptions intended to structure the documentation; they must be replaced by the actual vehicle/item safety work products before any compliance statement.

## 9. SOTIF Working Concept

**ISO 21448:2022 context.** SOTIF hazards arise from functional insufficiencies or reasonably foreseeable misuse without a malfunction; the standard provides an argument framework and scenario areas (known safe, known unsafe, unknown unsafe, unknown safe), with the goal of shrinking unsafe areas through function improvement, ODD restriction and validation. Faults covered by ISO 26262, cybersecurity threats and hazards directly caused by the technology are outside its scope ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-25; [TUV SUD SOTIF whitepaper](https://www.tuvsud.com/-/jssmedia/global/pdf-files/whitepaper-report-e-books/tuvsud-sotif.pdf), accessed 2026-12-25).

**Illustrative SOTIF analysis for this ECU**

| Area | Example performance limitation / triggering condition | Mitigation in this design | Residual risk / open evidence |
|---|---|---|---|
| Perception - weather/lighting | Fog, rain/spray, low sun/glare, night, tunnels, snow; reduced camera/LiDAR range | Health/SOTIF trigger flags, degraded mode, ODD restriction, cross-modality checks, time-sync validity | Unknown-unsafe scenario coverage and acceptance thresholds; field data on blockage/detection failure |
| Perception - occlusion/contamination | Mud/ice/stone chip on lens/radar/LiDAR cover; sensor field-of-view blocked by cargo/bike rack | Blockage detection, health flags, cleaning/heating request via VIF/body, feature restriction | Cleaning effectiveness, blockage detection rates, false positives |
| Perception - objects/scenes | Out-of-distribution objects, unusual trailers, roadworks, phantom/projected targets, adversarial patterns | Cross-modality plausibility, low-confidence gating, no single-modality confirmed high-confidence object without corroboration, validation suite | Adversarial robustness, long-tail scenario coverage, ML model assurance (ISO/PAS 8800) |
| DMS - driver diversity/conditions | Sunglasses/IR-absorbing eyewear, face coverings, extreme head pose, diverse skin tones/ages, strong sunlight, passenger occlusion | Confidence reduction, Degraded/Unavailable state, SOTIF trigger monitoring, indirect fallback where configured | Bias/fairness and coverage across population; false attentive/false drowsy rates; regulatory DDAW performance |
| Planning - behaviour/limits | Aggressive cut-ins, unusual road geometry, friction uncertainty, sensor noise, driver misuse (hands off/eyes off) | Dynamics envelope checks, low-confidence conservative limits, ODD/driver-state supervision, takeover/MRM, driver override | Friction estimation and envelope limits are partly chassis-owned; scenario validation |
| HMI - warning/takeover | Driver misses warning, misinterpretation, too many warnings, HMI latency/failure | Escalating multi-channel warnings via HMI/body, timeout escalation, fallback path, feature restriction | Human-factors validation, warning effectiveness studies, takeover-time distribution |

**SOTIF process/working approach (illustrative):** define ODD and intended functionality per feature; perform hazard identification and SOTIF analysis (functional insufficiencies, triggering conditions, foreseeable misuse); specify performance requirements and degradation/ODD restriction; design mitigations (health/confidence flags, cross-checks, fallback, warnings, limits); validate with simulation, HIL, proving ground and vehicle tests covering known unsafe and unknown unsafe scenarios; monitor field performance (disengagements, interventions, near-misses, SOTIF trigger flags, sensor health/degradation) and feed findings back into the SOTIF argument and ODD. AI/ML elements (perception, DMS) follow ISO/PAS 8800:2024 for safety-related AI properties; validation data must cover diverse populations and environments, with model/version change control tied to the update process. **No quantitative residual-risk acceptance threshold is asserted here**; acceptance criteria are OEM/feature/market-specific and subject to safety review.

## 10. Cybersecurity Working Concept

**ISO/SAE 21434 / UNECE R155 context.** Cybersecurity risk management spans concept, development, production, operation, maintenance and decommissioning; UNECE R155 requires a certified CSMS and vehicle type approval with risk assessment against its Annex 5 threat catalogue. Security controls must be designed for the ECU's external and internal interfaces, including update and diagnostic paths ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), accessed 2026-12-25).

**Illustrative threat and control summary (TARA working notes, not a completed TARA)**

| Asset / interface | Example threat | Potential impact | Controls (illustrative) |
|---|---|---|---|
| Camera/radar/LiDAR/ultrasonic inputs | Spoofing, replay, phantom projection, blinding/jamming, corrupted frames | False/missed detection, false intervention | E2E on CAN FD, authenticated/integrity-checked transport where supported, cross-modality plausibility, health/anomaly counters, SOTIF/security logs, sensor tamper checks |
| CAN FD vehicle bus | Injection of steering/brake/torque requests, masquerade, flooding, bus-off | Unintended actuation/loss of assist | Safety-island firewall + release token, E2E + SecOC/MAC where required, whitelist/rate limits, gateway segmentation, chassis arbitration/envelope limits, IDS/logging |
| SOME/IP / Ethernet services | Service spoofing, discovery hijack, malformed/replayed messages, DoS | Wrong vehicle state, unauthorized HMI/body action, feature manipulation | SOME/IP-SD/authentication policy, version/TTL/timeouts, E2E/authentication for safety services, firewall whitelist, rate limiting, hypervisor isolation |
| Diagnostic access (DoIP/UDS) | Unauthorised coding/routines/flashing, session hijack, brute force | Safety configuration bypass, malicious firmware | 0x27/0x29 authentication, session/security timeout/lockout, vehicle-state gating, gateway authentication, secure debug lock, audit logging |
| OTA / update channel | Tampered/unsigned/downgraded package, interrupted update | Malicious software/model/map/calibration, bricking | Secure boot/HSM, signed package verification, anti-rollback, A/B slots/rollback, standstill/power preconditions, post-update self-test, RXSWIN/version register |
| Model/map/calibration/config | Tampering or version mismatch | Systematic perception/planning/DMS errors | Signed/versioned packages, pinned approved triple, signature/CRC checks, mismatch blocks activation, authenticated writes |
| DMS camera and data | Raw image leakage, biometric identification, camera replay/tamper | Privacy violation, false driver state | Volatile-only frame processing, immediate deletion, no raw storage/transmission, no biometric ID, signed model/config, tamper/replay detection, debug lock |
| Compute SoC / Linux VM | Compromised QM guest trying to reach actuation or safety VM memory | Loss of safety/actuation integrity | Hypervisor isolation, no CAN/Ethernet actuator mapping for QM VM, VIF firewall/FFI, least privilege/IAM, secure boot/measured launch, monitoring/logging |
| Debug/production interfaces | Unauthorised debug/flash access | Key/firmware extraction, tampering | Debug locked in series life, authenticated unlock with traceability, HSM-protected keys, production key provisioning/zeroisation |
| Backend/CSMS link (via connectivity) | Spoofed telemetry/commands, certificate misuse | Wrong fleet/update decisions, security event suppression | TLS/mutual authentication via connectivity, certificate lifecycle, signed logs, incident response, key revocation |

**Security working approach:** perform TARA per ISO/SAE 21434 for each feature/variant and update it as architecture changes; map controls to cybersecurity requirements/goals; verify via penetration testing, fuzzing, secure-boot/config tests, firewall tests and privacy audits; monitor field security events through the CSMS; support security updates/incident response under R155/R156 and ISO 24089. Controls not implemented in this ECU (gateway/TSN, connectivity cloud link, OEM PKI/CSMS) are owned by the respective domains/platform. No claim of R155 certification is made here.

## 11. Diagnostics, Service and Update Concept

**Diagnostic concept (illustrative).** The diagnostic architecture exposes the ECU as a UDS server via DoIP (ISO 13400-2) and/or UDS over CAN FD (ISO 15765-2) through the gateway. The source of truth for service IDs is the vehicle diagnostic specification; this concept assumes the following service groups ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), accessed 2026-12-25):

- **Sessions/reset/communication:** 0x10 DiagnosticSessionControl, 0x11 ECUReset, 0x3E TesterPresent, 0x28 CommunicationControl, 0x85 ControlDTCSetting.
- **Data/faults:** 0x22 ReadDataByIdentifier (versions, sensor health, counters, temps, policy/model/calibration versions), 0x19 ReadDTCInformation, 0x14 ClearDiagnosticInformation, 0x2E WriteDataByIdentifier (authenticated coding/config).
- **Routines/actuator control:** 0x31 RoutineControl for camera/LiDAR/radar alignment and calibration, sensor self-test, blockage counter reset, safety-monitor self-test, firewall/policy self-test, DMS camera/IR self-test, NvM/config check; 0x2F InputOutputControlByIdentifier limited and vehicle-state interlocked.
- **Security/update:** 0x27 SecurityAccess and/or 0x29 Authentication; 0x34/0x36/0x37 download/transfer/exit through the update master/bootloader.

**DTC classes (illustrative):** sensor blocked/contaminated/calibration invalid; sensor timeout/E2E/time-sync loss; perception degradation/phantom/spoof anomaly; planning disengagement/deadline miss/out-of-envelope request/ODD exit; VIF bus-off/timeout/firewall violation/actuator rejection; safety-island monitor mismatch/watchdog/lockstep; DMS camera blocked/IR fault/face loss/config invalid; thermal/voltage; model/map/calibration/policy mismatch; update/rollback failure. DTC status, debounce, healing, snapshot/freeze-frame contents and numbers are OEM-defined; safety-island functional-safety faults are recorded separately and linked to service DTCs where the diagnostic concept requires.

**Service flow example - camera calibration after windscreen replacement (illustrative):** vehicle stationary + authenticated session -> 0x31 alignment routine guides/validates calibration target or dynamic calibration -> PERCEPT validates new calibration and version -> if pass, calibration-valid flag set and feature availability restored; if fail or interrupted, feature remains blocked/DTC stored; routine cannot run while driving. Similar flows apply to LiDAR/radar alignment, DMS camera and safety-monitor/firewall self-tests.

**Update concept:** UCM/V-UCM or OEM update master orchestrates; package authenticity/version/compatibility and vehicle standstill/power sufficiency are checked before activation; A/B slot or recovery image with rollback; the approved software + perception/planning model + HD map + calibration combination is pinned and validated together; post-update self-tests include security signature check, sensor calibration validation, safety-monitor/firewall self-test and HIL/vehicle functional regression before re-enabling features; RXSWIN/software register updated where type-approval-relevant; failures roll back to the previous approved combination and report to the tester/backend (UN R156, ISO 24089, AUTOSAR UCM; [ADAS domain README](../../book/02-domains/adas/README.md) section 5.4).

**Event data/recording:** EDR event data and, for L3 automated driving, DSSAD active-state/system-initiated lane-change recording where UN R157 applies ([UNECE press release](https://unece.org/media/transport/Vehicle-Regulations/press/368227), accessed 2026-12-25); development and field logs are timestamped, privacy-controlled and retention-limited; raw DMS frames are never recorded.

## 12. Verification and Validation Approach

| Area | Methods / planned tests | Pass criteria (illustrative) |
|---|---|---|
| Perception/fusion | SIL recorded-data replay, HIL sensor injection, test-track fog/glare/occlusion/cut-in scenarios, fault injection (`UT/IT/HIL/SIL/SEC-PERCEPT-*` in [SWC-ADAS-PERCEPT](swcs/SWC-ADAS-PERCEPT.md) section 9) | Fused-model timing <= 50 ms; correct degradation/recovery; no confirmed phantom high-confidence track; DTC/status correct |
| Planning/safety | SIL with vehicle model, HIL ACC/AEB/LKA/override/ODD-exit/out-of-envelope/timeout tests, safety-monitor handshake fault injection, proving-ground tests | Request within envelope; override/loss-of-approval cancels within budget; no unapproved/stale request forwarded; fallback/MRM as specified |
| Vehicle interface/FFI | HIL CAN FD/SOME/IP/E2E/firewall/arbitration/low-voltage tests, security fuzzing/flood/replay, vehicle integration with chassis/powertrain/body ECUs | Driver/ESC priority respected; no unapproved frame reaches bus; safe defaults on loss; authenticated routines work; timings met |
| DMS/privacy | HIL/SIL diverse-driver and occlusion/IR-fault tests, warning escalation, privacy audit (memory/bus/storage), camera tamper/security tests, vehicle trials | No raw frame retention/export; correct degraded/unavailable/warning behavior; latency <= 150 ms; no false attentive state |
| FFI/timing | Hypervisor isolation tests, QM stress/GPU/NPU load, thermal throttling, WCET/jitter measurement, DFA review | Safety cycles meet deadlines under worst-case QM/thermal load; isolation violations detected/blocked; evidence recorded |
| SOTIF | Scenario-based simulation, HIL, proving ground and vehicle validation; triggering-condition coverage; field monitoring plan | Residual-risk acceptance criteria approved by safety/feature owners; unknown-unsafe areas addressed; field feedback loop in place |
| Cybersecurity | TARA review, penetration test, fuzzing, secure boot/update/signature tests, diagnostic authentication, key/debug tests, incident-response tabletop | No high-risk threat unmitigated for the target feature; controls verified; security events logged/exported as specified |
| Diagnostics/update | UDS service conformance, DTC/freeze-frame, routine/security tests, OTA A/B/rollback/interruption/power-loss tests, post-update regression | Services/security/timeout behavior conform; rollback restores known-good combination; feature blocked on version mismatch |
| Safety case/confirmation | HARA/DFA/FMEDA/safety case reviews, confirmation measures per ISO 26262-2, assessor review | Plans/results complete and traceable; open items tracked to closure |

**Test environment needs:** HIL bench with simulated sensors and chassis/powertrain/body/gateway models; sensor data replay and scenario injection; hypervisor/QM stress rig; thermal chamber; supply/brown-out and EMC test setup; test-track/vehicle with diverse drivers for DMS; security test lab and privacy audit tools. Test results must be linked to requirement/scenario IDs as shown in [requirements-trace.md](requirements-trace.md).

## 13. Open Questions, Reality Cross-Check and References

**Open questions**

- What HARA/DFA/FMEDA results confirm SG-ADAS-01..04, ASIL values and the B(D)+B(D) decomposition, and is the DFA evidence sufficient for the assessor?
- What is the exact L2/L3 feature scope, MRM/handover timing, redundant compute/actuation/power architecture and DMS authority for the target program?
- What measured power/thermal data on the selected SoC/hypervisor/OS supports the illustrative budgets, and what thermal/ambient specification applies to the mounting location?
- Which SOTIF/ISO/PAS 8800 validation coverage and field-monitoring metrics are accepted for perception, planning and DMS, and how are model updates re-validated?
- Which TARA threats/controls are inherited from gateway/chassis/connectivity/OEM backend, and how are crypto keys, SecOC, certificates and security-event reporting integrated end-to-end?
- Which diagnostic routines, DTC numbers, freeze-frame contents, update orchestration and RXSWIN rules are defined by the OEM diagnostic/type-approval specification?
- How are DMS privacy requirements (EU and other markets), driver notice/consent and "no biometric identification" expectations documented and audited for the target markets?

**Reality cross-check**

| Claim | Reality / source | Notes |
|---|---|---|
| Mixed-criticality ADAS controllers pair a high-performance SoC running rich OS/Adaptive AUTOSAR with an independent lockstep safety island/MCU | [TI Jacinto 7](https://www.ti.com/lit/po/sprad57/sprad57.pdf), [NXP safety processor](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf), [Qualcomm Ride Flex](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality), [NVIDIA DRIVE OS FSI](https://developer.nvidia.com/docs/drive/drive-os/7.2.5/public/drive-os-migration-guide/fsissp_changes.html), [ADAS domain README](../../book/02-domains/adas/README.md) | accessed 2026-12-25. Vendor examples; exact hardware/power/thermal numbers here are illustrative. |
| ISO 26262-9 requires independence/DFA evidence for ASIL decomposition; ISO 26262-6 covers coexistence/FFI; ISO 21448 and ISO/PAS 8800 cover SOTIF/AI | [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 21448:2022](https://www.iso.org/standard/77490.html), [ISO/PAS 8800:2024](https://www.iso.org/standard/83303.html) | accessed 2026-12-25. Normative; all allocations/mechanisms here are illustrative pending actual HARA/DFA/safety case. |
| Safe-stop/MRM and L3 handover are vehicle/regulatory concepts; UN R157 defines ALKS handover/override/MRM expectations | [UN R157 01 series](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf), [UNECE press release](https://unece.org/media/transport/Vehicle-Regulations/press/368227), [ADAS domain README](../../book/02-domains/adas/README.md) | accessed 2026-12-25. Normative for ALKS; this ECU's MRM implementation is illustrative. |
| ISO/SAE 21434 and UN R155/R156 require managed cybersecurity and software updates; AUTOSAR HSM/secure boot is industry baseline | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), [AUTOSAR Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) | accessed 2026-12-25. Normative/standard context; specific controls are engineering assumptions/practice. |
| DMS warnings are regulated in the EU with privacy constraints (no unnecessary retention, no biometric identification including facial recognition, immediate deletion after processing) | [Regulation (EU) 2019/2144](https://eur-lex.europa.eu/eli/reg/2019/2144/oj/eng) Article 6 and recital 10; [Regulation (EU) 2021/1341](https://eur-lex.europa.eu/eli/reg_del/2021/1341/oj/eng); [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj) | accessed 2026-12-25. Normative; specific implementation/verification is OEM/market-specific. |
| Power/thermal/latency values in this page are engineering assumptions, not measured or standard values | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) supplies functional-class context; [ADAS domain README](../../book/02-domains/adas/README.md) timing discussion; repository [working concept template](../../templates/ecu-template.md)/playbook conventions | accessed 2026-12-25. Replace with measured/specified values before design release. |

**References**

1. [ADAS/AD domain README](../../book/02-domains/adas/README.md); [chassis](../../book/02-domains/chassis/README.md), [powertrain](../../book/02-domains/powertrain/README.md), [body](../../book/02-domains/body/README.md), [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [infotainment](../../book/02-domains/infotainment/README.md), [connectivity](../../book/02-domains/connectivity/README.md) READMEs; [README.md](README.md), [architecture.md](architecture.md), [requirements-trace.md](requirements-trace.md), SWC pages (accessed 2026-12-25).
2. [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 21448:2022](https://www.iso.org/standard/77490.html), [ISO/PAS 8800:2024](https://www.iso.org/standard/83303.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html) (accessed 2026-12-25).
3. [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), [UN R156 EUR-Lex 2021/388](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng), [UN R157 01 series](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf), [UNECE press release](https://unece.org/media/transport/Vehicle-Regulations/press/368227) (accessed 2026-12-25).
4. [Regulation (EU) 2019/2144](https://eur-lex.europa.eu/eli/reg/2019/2144/oj/eng), [Regulation (EU) 2021/1341](https://eur-lex.europa.eu/eli/reg_del/2021/1341/oj/eng), [Regulation (EU) 2016/679](https://eur-lex.europa.eu/eli/reg/2016/679/oj) (accessed 2026-12-25).
5. [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [ISO 15765-2:2016](https://www.iso.org/standard/66574.html), [ISO 11898-2:2026](https://www.iso.org/standard/90697.html) (accessed 2026-12-25).
6. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), [Classic Platform](https://www.autosar.org/standards/classic-platform/), [AP Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), [AP Safety Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf), [Security Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), [Platform Health Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf), [UCM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [E2E Protocol R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), [SOME/IP Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) (accessed 2026-12-25).
7. [IEEE 802.1AS](https://standards.ieee.org/ieee/802.1AS/7104/), [MIPI CSI-2](https://www.mipi.org/specifications/csi-2), [SAE J3016_202609](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles) (accessed 2026-12-25).
8. [TI Jacinto 7 safety](https://www.ti.com/lit/po/sprad57/sprad57.pdf), [NXP safety processor block diagram](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf), [Qualcomm Ride Flex](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality), [NVIDIA DRIVE OS FSI guide](https://developer.nvidia.com/docs/drive/drive-os/7.2.5/public/drive-os-migration-guide/fsissp_changes.html), [QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety) (accessed 2026-12-25).
9. [TUV SUD SOTIF whitepaper](https://www.tuvsud.com/-/jssmedia/global/pdf-files/whitepaper-report-e-books/tuvsud-sotif.pdf), [Nassi et al., Phantom of the ADAS](https://dl.acm.org/doi/10.1145/3372297.3423359), [arXiv:2307.11940](https://arxiv.org/abs/2307.11940) (accessed 2026-12-25).
10. Repository pages: [hypervisor and mixed criticality](../../book/03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md), [HPC](../../book/03-platform/hpc/README.md), [middleware](../../book/03-platform/middleware/README.md), [diagnostics](../../book/03-platform/diagnostics/README.md), [UDS services](../../book/03-platform/diagnostics/uds-services.md), [DTC and DEM](../../book/03-platform/diagnostics/dtc-and-dem.md), [V-model page](../../book/06-design/v-model-and-spec-kit.md), playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), [traceability matrix](../../book/04-requirements/traceability-matrix.md) (accessed 2026-12-25).
