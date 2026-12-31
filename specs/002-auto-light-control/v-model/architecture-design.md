# Architecture Design: Automatic Low-Beam Control (Auto Light Control)

**Feature Branch**: `002-auto-light-control`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/002-auto-light-control/v-model/system-design.md`

## Overview

This architecture design decomposes the eight system components of Automatic Low-Beam Control into ten software architecture modules allocated across the BCM SWC `SWC-BCM-LIGHT`, the lighting-driver SWC `SWC-LIGHT-BEAM` and shared diagnostic/security services. The decomposition keeps the ASIL A (illustrative) lighting path (switch/sensor conditioning, state arbitration, lamp command, lamp health, fault/limping and power/timing supervision) separated from QM diagnostic, configuration and logging modules, and defines explicit interface contracts for every module so that no module is a black box.

The architecture follows IEEE 42010 / Kruchten 4+1 views: logical component breakdown, process/dynamic behavior, interface contracts, data flow and safety/cybersecurity views. The state machine uses OFF, POSITION, DRL, LOW_BEAM and FAULT as defined in `system-design.md`.

## ID Schema

- **Architecture Module**: `ARCH-NNN` - sequential identifier for each module.
- **Parent System Components**: comma-separated `SYS-NNN` list per module (many-to-many).
- **Cross-Cutting Tag**: `[CROSS-CUTTING]` for infrastructure/utility modules not traceable to a specific SYS.
- Example: `ARCH-004` with parent system components `SYS-004` maps the lamp command and telltale output implementation.

## Logical View - Component Breakdown (IEEE 42010 / Kruchten 4+1)

| ARCH ID | Name | Description | Parent System Components | Type |
|---------|------|-------------|--------------------------|------|
| ARCH-001 | Switch Signal Adapter | Receives, validates and decodes `LightSwitchSts` frames and publishes the normalized switch state and switch fault events | SYS-001 | Component |
| ARCH-002 | Ambient Light Conditioner | Validates `RlsAmbientLight` frames, filters illuminance, implements debounce, hysteresis, tunnel and OFF-delay logic and raises sensor fault events | SYS-002 | Component |
| ARCH-003 | Lighting Mode State Machine | Maintains the OFF/POSITION/DRL/LOW_BEAM/FAULT state machine and arbitrates manual switch, AUTO, power-mode and fault-override inputs | SYS-003 | Component |
| ARCH-004 | Lamp and Telltale Command Mapper | Maps the active lighting state to per-channel lamp mode requests for SWC-LIGHT-BEAM and to body CAN telltale/status frames | SYS-004 | Component |
| ARCH-005 | Driver Feedback and Lamp Health Monitor | Processes lighting-driver feedback, detects open/short/LED/over-temperature faults, manages retry and cooldown counters and publishes lamp health | SYS-005 | Component |
| ARCH-006 | Fault Handler and Limp-Home Coordinator | Aggregates sensor, switch, communication and driver faults, decides degraded/manual fallback, gates recovery and issues the fault override | SYS-006 | Component |
| ARCH-007 | DTC and UDS Diagnostic Server | Owns DTC memory, freeze-frame snapshots, aging/healing, UDS services 0x19/0x14/0x22, DID data and NvM persistence | SYS-007 | Service |
| ARCH-008 | Configuration and Update Authenticator | Validates CRC and signature of calibration/OTA blocks, maintains active and default calibration, and raises security audit events | SYS-007 | Service |
| ARCH-009 | Execution and Power Mode Supervisor | Provides the 10 ms cyclic schedule, timing and deadline monitoring, watchdog and E2E supervision, READY/sleep/wake and supply-voltage supervision | SYS-008 | Component |
| ARCH-010 | Security Event and Diagnostic Logger | [CROSS-CUTTING] Provides tamper-evident security and audit event persistence shared by ARCH-006, ARCH-007, ARCH-008 and ARCH-009; not owned by a single SYS | [CROSS-CUTTING] - shared audit and security-event record store required by SYS-006, SYS-007, SYS-008 and SYS-009 | Utility |

### Logical View Block Diagram

```mermaid
flowchart LR
    RLS["RLS LIN sensor"] --> A2["ARCH-002 Ambient Light Conditioner"]
    SW["Light switch"] --> A1["ARCH-001 Switch Signal Adapter"]
    A1 --> A3["ARCH-003 Lighting Mode State Machine"]
    A2 --> A3
    A2 --> A6["ARCH-006 Fault Handler and Limp-Home Coordinator"]
    A3 --> A4["ARCH-004 Lamp and Telltale Command Mapper"]
    A4 --> DRV["SWC-LIGHT-BEAM lighting driver"]
    DRV --> A5["ARCH-005 Driver Feedback and Lamp Health Monitor"]
    A5 --> A6
    A6 --> A3
    A9["ARCH-009 Execution and Power Mode Supervisor"] --> A3
    A9 --> A6
    A4 --> CL["Cluster telltale on body CAN"]
    A3 --> A7["ARCH-007 DTC and UDS Diagnostic Server"]
    A6 --> A7
    A7 --> A4
    A8["ARCH-008 Configuration and Update Authenticator"] --> A2
    A8 --> A3
    A7 --> A10["ARCH-010 Security Event and Diagnostic Logger"]
    A8 --> A10
    A9 --> A10
```

## Process View - Dynamic Behavior (Kruchten 4+1)

### Interaction: Normal Automatic Low-Beam Activation

```mermaid
sequenceDiagram
    participant SW as Light Switch
    participant A1 as ARCH-001 Switch Signal Adapter
    participant RLS as RLS LIN Sensor
    participant A2 as ARCH-002 Ambient Light Conditioner
    participant A3 as ARCH-003 Lighting Mode State Machine
    participant A4 as ARCH-004 Lamp and Telltale Command Mapper
    participant DRV as SWC-LIGHT-BEAM Lighting Driver
    participant A7 as ARCH-007 DTC and UDS Diagnostic Server
    SW->>A1: LightSwitchSts frame AUTO
    A1->>A3: NormalizedSwitchState AUTO valid
    RLS->>A2: RlsAmbientLight frame 500 lux
    A2->>A2: CRC range check then debounce hysteresis
    A2->>A3: AmbientLightCondition darkness valid
    A3->>A3: READY and AUTO and darkness activates LOW_BEAM
    A3->>A4: LampModeRequest LOW_BEAM
    A4->>DRV: BcmLampModeReq LOW_BEAM and POSITION with E2E
    DRV-->>A4: LampStateReport applied and lamp feedback
    A4->>A4: publish LowBeamTelltaleSts on body CAN
    A4->>A7: LightingStatusSnapshot
    Note over RLS,A4: end-to-end activation target 300 ms illustrative
```

**Concurrency Model**: AUTOSAR Classic OS tasks on the BCM. A 10 ms cyclic task (illustrative) executes ARCH-001, ARCH-002, ARCH-003, ARCH-004 and ARCH-009 in a fixed runnable order; ARCH-005 runs in the 10 ms driver-feedback path; ARCH-006 and ARCH-007 run on event-triggered runnables; ARCH-008 runs at startup, on coding change and on update request. The lighting driver executes SWC-LIGHT-BEAM on its own 10 ms task and communicates over the E2E-protected bus.
**Synchronization Points**: RTE implicit sender-receiver synchronization per runnable; an OS resource protects the shared double-buffered `LampModeRequest`; NvM write jobs are serialized in ARCH-007; NvM read at startup completes before the first automatic evaluation (ARCH-009 gates READY until init complete).

### Interaction: Sensor Fault, Fallback and DTC Storage

```mermaid
sequenceDiagram
    participant A2 as ARCH-002 Ambient Light Conditioner
    participant A6 as ARCH-006 Fault Handler and Limp-Home Coordinator
    participant A3 as ARCH-003 Lighting Mode State Machine
    participant A4 as ARCH-004 Lamp and Telltale Command Mapper
    participant A7 as ARCH-007 DTC and UDS Diagnostic Server
    participant A10 as ARCH-010 Security Event and Diagnostic Logger
    participant CL as Cluster Telltale
    A2->>A6: SensorFaultEvent B1A00 invalid or implausible
    A6->>A3: FaultOverride active with fallback POSITION
    A3->>A4: LampModeRequest FAULT fallback POSITION
    A4->>CL: LowBeamTelltaleSts fault indication
    A6->>A7: FaultRecord with snapshot fields
    A7->>A7: debounce and confirm DTC in NvM
    A7-->>A6: DTC stored and active
    A6->>A10: SecurityAuditEvent fault record
    A10->>A10: append NvM ring buffer entry
```

**Concurrency Model**: Events from ARCH-002/ARCH-005 are queued to ARCH-006 and processed in the next 10 ms cycle (illustrative); ARCH-007 DTC confirmation uses AUTOSAR Dem debounce in its own main function; ARCH-010 logging is asynchronous with a bounded queue.
**Synchronization Points**: Event queue critical section; NvM job queue; `FaultOverride` double buffer read atomically by ARCH-003.

## Interface View - API Contracts (Kruchten 4+1)

### ARCH-001: Switch Signal Adapter

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | `LightSwitchSts` | uint8 position, uint8 counter, uint8 crc, uint8 validity | LIN/CAN frame via Com and RTE | 20 ms period (illustrative); timeout 50 ms; CRC and counter checked |
| Output | `NormalizedSwitchState` | enum + bool valid + uint32 timestamp | RTE sender-receiver | Published each 10 ms task; valid only after accepted frame |
| Output | `SwitchFaultEvent` | uint8 reason, uint32 timestamp | RTE event | Invalid frame, counter repeat or timeout; debounced 2 consecutive frames |
| Exception | `E_SWITCH_FRAME_INVALID` | error code | RTE event to ARCH-006 | Raised on CRC, range, counter or timeout violation; output flagged invalid |

### ARCH-002: Ambient Light Conditioner

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | `RlsAmbientLight` | uint16 rawLux, uint8 status, uint8 counter, uint8 crc | LIN frame via Com and RTE | 20 ms period; 0..200000 lux; 0xFFFF invalid; timeout 60 ms |
| Input | `CalibrationParams` | uint16 onThreshold, uint16 offThreshold, uint16 debounceMs, uint16 tunnelMs, uint32 offDelayMs | RTE from ARCH-008/ARCH-007 | onThreshold <= 1000 lux, offThreshold >= 7000 lux, offDelayMs 5000..300000 ms |
| Output | `AmbientLightCondition` | uint32 filteredLux, bool darkness, uint8 confidence, enum filterState | RTE sender-receiver | Updated each 10 ms task; darkness false on any invalid input |
| Output | `SensorFaultEvent` | uint8 faultClass, uint32 timestamp | RTE event to ARCH-006 | Classes invalid, short, open, implausible, timeout |
| Exception | `E_SENSOR_INVALID`, `E_SENSOR_IMPLAUSIBLE`, `E_SENSOR_TIMEOUT` | error codes | RTE event | Raised on range/status/CRC, stuck/step or timeout violation |

### ARCH-003: Lighting Mode State Machine

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | `NormalizedSwitchState` | enum + validity | RTE receiver | Valid values OFF, AUTO, POSITION, LOW_BEAM; HIGH_BEAM/FLASH passed through |
| Input | `AmbientLightCondition` | uint32 lux, bool darkness, uint8 confidence | RTE receiver | Used only when switch is AUTO and power mode READY |
| Input | `FaultOverride` | bool active, enum fallbackMode, uint8 reason | RTE client-server | Active forces FAULT state within one task cycle |
| Input | `TimingPowerStatus` | bool ready, bool sleep, uint16 voltageMv, uint32 tick | RTE receiver | READY required for automatic activation |
| Output | `LampModeRequest` | enum mode, uint16 channelMask, bool telltaleReq, uint8 requestCounter | RTE sender-receiver | Valid modes OFF, POSITION, DRL, LOW_BEAM, FAULT; updated each 10 ms |
| Output | `LightingStatusSnapshot` | mode, lux, switch, channelMask, faultReason | RTE to ARCH-007 | Consistent copy for DTC freeze frame |
| Exception | `E_INVALID_TRANSITION` | error code | Internal guard | Unexpected event keeps current state, logs, and defaults to OFF when state invalid |

### ARCH-004: Lamp and Telltale Command Mapper

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | `LampModeRequest` | enum mode, uint16 channelMask, bool telltaleReq | RTE receiver | Accepted only with valid mode and channel mask |
| Input | `FaultIndicationRequest` | bool dtcActive, bool telltaleFault, uint8 dtcCode | RTE receiver | Fault flag ORed into telltale request |
| Input | `LampStateReport` | per-channel applied mode, fault flags, counter | Bus/RTE from SWC-LIGHT-BEAM | 20 ms cycle, E2E protected, timeout 100 ms |
| Output | `BcmLampModeReq` / `BcmAutoLightReq` | mode enum, channel mask, request counter, CRC | Bus frame via Com, E2E | 20 ms cycle; E2E Profile with rolling counter and Data ID |
| Output | `LowBeamTelltaleSts` | lamp/telltale state, fault flags, status counter, CRC | Body CAN FD frame | 20 ms cycle; 500 kbit/s; missing ack detected within 200 ms |
| Output | `LampCommandMirror` | channel mask, mode, counter, timestamp | RTE to ARCH-005 | Written in same task cycle as bus request |
| Exception | `E_DRIVER_TX_TIMEOUT`, `E_TELLTALE_ACK_TIMEOUT` | error codes | RTE event to ARCH-006/ARCH-007 | Raised on 100 ms driver feedback loss or 200 ms ack loss; outputs fail safe |

### ARCH-005: Driver Feedback and Lamp Health Monitor

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | `LampChFeedback` | channelId, current, voltage, driver status, fault flags | Bus/RTE from SWC-LIGHT-BEAM | 20 ms cycle; E2E protected; stale after 100 ms |
| Input | `LampStateReport` | applied mode per channel, fade status, limp-home flag | Bus/RTE | 20 ms cycle; correlated with LampCommandMirror |
| Output | `LampHealthStatus` | per-channel health, fault flags, retryCount, driverTemp | RTE sender-receiver | Updated each 10 ms task; fault flags debounced |
| Output | `LampFaultEvent` | channelId, faultClass, confirmed flag | RTE event to ARCH-006 | Classes open, short, overcurrent, overtemperature, internal |
| Exception | `E_FEEDBACK_STALE`, `E_CHANNEL_FAULT` | error code | RTE event | Stale feedback treated as channel unknown; fault confirmed within 500 ms |

### ARCH-006: Fault Handler and Limp-Home Coordinator

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | `SensorFaultEvent`, `SwitchFaultEvent`, `LampFaultEvent`, `CommFaultEvent` | fault class + timestamp | RTE events | Processed within one 10 ms cycle; multiple sources may be active |
| Input | `TimingPowerStatus` | ready, voltage, reset cause | RTE receiver | Under-voltage or init events gating |
| Output | `FaultOverride` | bool active, enum fallbackMode, uint8 reason | RTE client-server | Active while any source is active; fallback POSITION in AUTO |
| Output | `FaultRecord` | faultCode, source, severity, snapshotRequested | RTE to ARCH-007 | One record per confirmed fault; deduplicated by fault code |
| Output | `SafetyStatus` | bool asilPathHealthy, bool degraded, uint8 mask | RTE sender-receiver | Used by ARCH-004/ARCH-007 for telltale and DTC |
| Exception | `E_FAULT_QUEUE_OVERFLOW` | error code | Internal | Forces FAULT fallback and logs loss count |

### ARCH-007: DTC and UDS Diagnostic Server

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | `FaultRecord` | faultCode, source, severity, snapshot | RTE from ARCH-006 | Mapped to DTC B1A00, B1A01, B1A02, B1A10 to B1A13, B1A1E or U0100 (illustrative) |
| Input | `LightingStatusSnapshot` | lighting state and signal values | RTE | Captured at fault confirmation for freeze frame |
| Input | `UdsRequest` | service 0x19, 0x14, 0x22 and sub-function/data | Dcm indication | Session and security access checked before 0x14 clear and configuration services |
| Output | `UdsResponse` | positive response data or negative response code | Dcm | Per ISO 14229-1; configured P2/P2* timing |
| Output | `DtcNvMBlock` | DTC entries, status, snapshot, aging counters | NvM block | CRC protected; verified read-back; persistent across ignition cycles |
| Output | `FaultIndicationRequest` | dtcActive, telltaleFault, dtcCode | RTE to ARCH-004 | Reflects confirmed DTC state until healed/cleared |
| Exception | `E_NVM_WRITE_FAIL`, `E_UDS_ACCESS_DENIED` | error codes | Dcm/NvM | NvM write retried; access denied returns negative response and logs security event |

### ARCH-008: Configuration and Update Authenticator

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | `CalibrationCandidate` | version, on/off thresholds, debounceMs, tunnelMs, offDelayMs, channelMap, crc, signature | UDS/OTA package into RAM | CRC over payload; signature verified with provisioned public key; version monotonic |
| Input | `UpdateTrigger` | UDS WriteDataByIdentifier / RoutineControl / OTA activation | Dcm event | Requires authorized session and security access |
| Output | `ActiveCalibration` | validated parameter set + version | RTE/NvM | Activated only after validation; factory default remains in ROM |
| Output | `ConfigValidationResult` | accepted bool, reason, activeVersion | RTE/Dcm | Reason CRC, signature, range or version mismatch |
| Output | `SecurityAuditEvent` | eventId, reason, version, timestamp | RTE to ARCH-010 | Every reject and accept is logged |
| Exception | `E_CRC_MISMATCH`, `E_SIGNATURE_INVALID`, `E_PARAM_OUT_OF_RANGE` | error codes | Validation result | Reject candidate, keep previous/default calibration, log event |

### ARCH-009: Execution and Power Mode Supervisor

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | `OsTick`, `KL15`, `KL30Voltage`, `PowerModeFrame` | tick count, bool, mV, enum | OS/ADC/Com | 10 ms cyclic tick; supply range 9 V to 16 V nominal; under-voltage threshold 9 V |
| Input | `E2EStatus` | per-frame status from E2E library | RTE/BSW | Checks sensor, switch and lamp frames each cycle |
| Output | `TimingPowerStatus` | tick, ready, sleep, voltageMv, resetCause | RTE sender-receiver | READY true only after init and NvM read complete |
| Output | `SupervisoryFaultEvent` | reason code (overrun, under-voltage, over-voltage, E2E failure) | RTE event | Sent to ARCH-006 and ARCH-007 |
| Output | `SecurityAuditEvent` | reset or tamper event | RTE to ARCH-010 | Startup integrity failures logged |
| Exception | `E_TASK_OVERRUN`, `E_UNDER_VOLTAGE`, `E_WATCHDOG_WARN` | error codes | WdgM/OS alarm | Deadline miss triggers safe output and reset policy; no spurious lamp activation |

### ARCH-010: Security Event and Diagnostic Logger

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | `SecurityAuditEvent` | eventId, source, reason, timestamp, severity | RTE from ARCH-006/007/008/009 | Bounded queue; event rate limited |
| Output | `SecurityEventRecord` | eventId, source, reason, timestamp, sequenceNumber, CRC | NvM ring buffer | Write-once sequence number; CRC per record; retained per OEM policy |
| Output | `LogStatus` | entriesUsed, overflowCount, lastWriteResult | RTE/Dcm | Readable for service diagnostics |
| Exception | `E_LOG_FULL`, `E_LOG_WRITE_FAIL` | error codes | Internal | Ring overwrite oldest entry with overflow counter; write failure retried |

## Data Flow View - Data Transformation Chains (Kruchten 4+1)

### Data Flow: Automatic Activation Chain

| Stage | Module | Input Format | Transformation | Output Format |
|-------|--------|-------------|----------------|---------------|
| 1 | ARCH-002 | LIN frame `RlsAmbientLight` rawLux, status, counter, crc | Validate CRC/counter/range/status; apply debounce, hysteresis and tunnel filter | `AmbientLightCondition` filteredLux, darkness, confidence |
| 2 | ARCH-001 | LIN/CAN frame `LightSwitchSts` | Validate CRC/counter/timeout; decode switch enum | `NormalizedSwitchState` |
| 3 | ARCH-003 | Switch state, light condition, power status, fault override | Evaluate state transition table and priority rules | `LampModeRequest` mode and channel mask |
| 4 | ARCH-004 | `LampModeRequest` | Map mode to lamp channels; encode E2E frame; encode telltale frame | `BcmLampModeReq` bus frame and `LowBeamTelltaleSts` CAN frame |
| 5 | ARCH-005 | `LampChFeedback` and `LampStateReport` | Validate E2E and correlate feedback with command | `LampHealthStatus` per channel |

### Data Flow: Fault to DTC and Telltale Chain

| Stage | Module | Input Format | Transformation | Output Format |
|-------|--------|-------------|----------------|---------------|
| 1 | ARCH-002 or ARCH-005 | Invalid frame or driver fault flag | Classify fault and create event with timestamp | `SensorFaultEvent` or `LampFaultEvent` |
| 2 | ARCH-006 | Fault events, timing status | Aggregate active sources; decide override and fallback; request snapshot | `FaultOverride`, `FaultRecord` |
| 3 | ARCH-004 | `FaultOverride` fallback mode and `FaultIndicationRequest` | Map fallback to POSITION-only lamp request and fault telltale | `BcmLampModeReq` POSITION, `LowBeamTelltaleSts` fault |
| 4 | ARCH-007 | `FaultRecord` and `LightingStatusSnapshot` | Debounce/confirm DTC; capture freeze frame; write NvM | DTC entry with status byte and snapshot |
| 5 | ARCH-007 | UDS request 0x19/0x14/0x22 | Apply session/security checks; read or clear DTC memory | UDS response or negative response code |
| 6 | ARCH-010 | Security/audit events | Serialize with sequence number and CRC | NvM ring buffer record |

### Data Flow: Calibration and Update Chain

| Stage | Module | Input Format | Transformation | Output Format |
|-------|--------|-------------|----------------|---------------|
| 1 | ARCH-007 | UDS/OTA calibration package | Receive payload into candidate buffer; expose to authenticator | `CalibrationCandidate` with crc and signature |
| 2 | ARCH-008 | Candidate calibration, active version, ROM defaults | Verify CRC, signature, ranges (on <= 1000 lux, off >= 7000 lux, offDelay 5..300 s) and monotonic version | `ConfigValidationResult`, `ActiveCalibration` or fallback |
| 3 | ARCH-002, ARCH-003 | Active or default calibration | Use validated thresholds, debounce, tunnel and off-delay parameters | Filter configuration used each 10 ms cycle |
| 4 | ARCH-010 | Accept/reject audit event | Persist with sequence number and CRC | Security event record |

### Safety Integrity Decomposition

| Parent Component | Parent Level | Child Module | Child Level | Independence Argument |
|-----------------|--------------|--------------|-------------|----------------------|
| SYS-001 | ASIL A (illustrative) | ARCH-001 | ASIL A (illustrative) | Single module, E2E-checked input, validity gating before publication |
| SYS-002 | ASIL A (illustrative) | ARCH-002 | ASIL A (illustrative) | Single module with range, rate and stuck plausibility checks |
| SYS-003 | ASIL A (illustrative) | ARCH-003 | ASIL A (illustrative) | Duplicated state plus program-flow check; safe default OFF |
| SYS-004 | ASIL A (illustrative) | ARCH-004 | ASIL A (illustrative) | E2E-protected output; driver fail-safe on timeout |
| SYS-005 | ASIL A (illustrative) | ARCH-005 | ASIL A (illustrative) | Independent feedback path and 500 ms detection |
| SYS-006 | ASIL A (illustrative) | ARCH-006 | ASIL A (illustrative) | Independent fault aggregation and override; QM modules cannot write override memory |
| SYS-007 | QM (diagnostics/config) | ARCH-007, ARCH-008 | QM | Memory partition from ASIL A modules; CRC/signature protected data; only validated outputs cross to ASIL path |
| SYS-008 | ASIL A (illustrative) | ARCH-009 | ASIL A (illustrative) | Watchdog, deadline monitor, voltage supervision and E2E checks |
| Cross-cutting | QM | ARCH-010 | QM | Logging only; write path isolated and bounded; no control output to lighting state |

### Defensive Programming

| Module | Invalid Input | Detection Method | Recovery Action |
|--------|--------------|------------------|-----------------|
| ARCH-001 | Unknown position code, CRC error, counter repeat, timeout | Range, CRC, counter and 50 ms timer checks | Reject frame, mark invalid, raise switch fault event |
| ARCH-002 | 0xFFFF, out-of-range lux, stuck value, step > 100000 lux, CRC error, timeout | Range, CRC, stuck timer, delta check, 60 ms timeout | Reject value, darkness false, raise sensor fault event |
| ARCH-003 | Invalid mode enum, inconsistent switch/fault combination, stale timing status | Enum range check, consistency guards, freshness check | Hold state or go OFF; log invalid transition; never energize unrequested channel |
| ARCH-004 | Missing feedback, E2E failure, channel mask out of range | E2E check, 100 ms timeout, mask validation | Request safe output, raise comm fault, keep telltale fault indication |
| ARCH-005 | Stale or contradictory feedback, fault class unknown | Freshness timer, correlation and enum validation | Mark channel unknown/faulty, avoid false healthy status |
| ARCH-006 | Fault queue overflow, unknown fault code | Bounded queue counter, enum check | Fail-safe FAULT override with POSITION fallback and log overflow |
| ARCH-007 | Invalid UDS length, unauthorized clear/write, NvM write failure | Dcm length/session/security checks; NvM result check | Negative response; retry NvM; preserve previous stored data |
| ARCH-008 | CRC/signature mismatch, threshold out of legal range, version rollback | CRC/signature verification, range checks, version comparator | Reject candidate, keep previous/default calibration, log audit event |
| ARCH-009 | Under/over-voltage, task overrun, E2E failure, watchdog warning | ADC threshold, deadline monitor, E2E status, WdgM | Reset timers/outputs, report supervisory fault, trigger safe reset if persistent |
| ARCH-010 | Queue full, NvM write failure | Queue counter, write result | Overwrite oldest with overflow count; retry write; never block control path |

### Temporal and Execution Constraints

| Module | Constraint Type | Value | Enforcement Mechanism |
|--------|----------------|-------|----------------------|
| ARCH-001 | Execution period / WCET | 10 ms cycle, <= 1 ms (illustrative) | OS cyclic task and deadline monitor |
| ARCH-002 | Execution period / WCET / response | 10 ms cycle, <= 2 ms; debounce 100 ms; on/off thresholds 1000/7000 lux; tunnel <= 2 s; off-delay 5..300 s (illustrative) | OS cyclic task, calibration validation, timer checks |
| ARCH-003 | Execution period / WCET | 10 ms cycle, <= 1 ms; state change within same cycle | OS cyclic task and program-flow monitor |
| ARCH-004 | Output period / E2E timeout | 20 ms bus cycle; 100 ms driver timeout; 200 ms telltale ack timeout (illustrative) | Com cyclic transmission and timeout supervision |
| ARCH-005 | Detection latency | <= 500 ms (illustrative) from fault to confirmed LampHealthStatus | Driver feedback debounce counter and deadline check |
| ARCH-006 | Event handling latency | <= 10 ms from fault event to FaultOverride (illustrative) | Event queue processed every 10 ms task; watchdog supervision |
| ARCH-007 | UDS response timing | Within configured ISO 14229-2 P2/P2* timing | Dcm response scheduling |
| ARCH-008 | Validation latency | Before activation/commit; no deadline impact on lighting control | Startup/update runnable outside cyclic control path |
| ARCH-009 | Tick jitter / deadline | 10 ms tick, deadline miss detection before 20 ms; ready within 300 ms after wake (illustrative) | OS alarm, WdgM, deadline supervision |
| ARCH-010 | Logging latency | Asynchronous; must not block 10 ms control task | Bounded non-blocking queue and NvM background job |

### Cybersecurity Controls (ISO/SAE 21434 / UN R155)

| Threat | Affected Interface | Control | Module |
|--------|--------------------|---------|--------|
| Spoofed or replayed LIN ambient-light frame claims darkness | RLS LIN bus | E2E CRC plus rolling counter freshness, range/rate/stuck plausibility | ARCH-002, ARCH-009 |
| Spoofed switch frame forces AUTO or LOW_BEAM | Switch LIN/CAN | E2E counter and CRC, timeout, range validation | ARCH-001, ARCH-009 |
| Forged or replayed lamp command | BCM-to-driver bus | AUTOSAR E2E profile on command and feedback frames, 100 ms timeout | ARCH-004, ARCH-005, ARCH-009 |
| Tampered calibration or OTA package changes thresholds | UDS/OTA channel | CRC plus digital signature, version check, legal-range check, default fallback | ARCH-008 |
| Unauthorized DTC clear or configuration write | UDS on CAN | Diagnostic session and security access checks in Dcm/ARCH-007; audit event | ARCH-007, ARCH-010 |
| Malicious diagnostic flood or log flooding | Diagnostic/event paths | Bounded queues, rate limiting, non-blocking logging, fail-safe control path | ARCH-006, ARCH-010 |
| Undetected tamper or security event | Internal events | Tamper-evident NvM ring buffer with sequence number and CRC; readable for monitoring | ARCH-010 |

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total Architecture Modules (ARCH) | 10 (10 active, 0 deprecated, 0 suspect) |
| Cross-Cutting Modules | 1 |
| Total Parent System Components Covered | 8 / 8 (100%) (active items only) |
| Modules per Type | Component: 7 \| Service: 2 \| Library: 0 \| Utility: 1 |
| **Forward Coverage (SYS->ARCH)** | **100%** |

## Derived Modules

None - all modules trace to existing system components.

## Glossary

| Term | Definition |
|------|------------|
| E2E Profile | AUTOSAR End-to-End protection profile with CRC, counter and Data ID. |
| Freeze frame | Snapshot of ambient lux, switch state, power mode, active channel and fault reason stored with a DTC. |
| Heal time | Continuous fault-free time required before leaving FAULT, 5 s illustrative. |
| Limp-home | Degraded operation keeping unaffected lamp channels available after a fault. |
| Plausibility filter | Range, rate-of-change and stuck-value validation of sensor inputs. |
| SOTIF | Safety Of The Intended Functionality analysis addressing sensor and environment limitations. |
| Tunnel bridge | Hold timer bridging short bright spikes before the OFF delay starts. |
