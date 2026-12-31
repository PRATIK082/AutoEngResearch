# System Design: Automatic Low-Beam Control (Auto Light Control)

**Feature Branch**: `002-auto-light-control`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/002-auto-light-control/v-model/requirements.md`

## Overview

This system design decomposes the automatic low-beam control feature into eight cooperating system components spanning the BCM software component `SWC-BCM-LIGHT`, the lighting driver software component `SWC-LIGHT-BEAM`, the rain/light sensor link, the body CAN bus and the diagnostic/configuration services. The decomposition follows the input -> conditioning -> arbitration -> output -> monitoring -> fault/diagnostic chain so that each requirement in `requirements.md` is allocated to a component and each component has a verifiable boundary.

The upstream handbook requirement `REQ-BODY-EXT-011` and scenario `SCN-BODY-EXT-012` are realised by the activation chain SYS-001/SYS-002 -> SYS-003 -> SYS-004 -> SYS-005, with SYS-006 enforcing manual fallback, SYS-007 owning DTC/configuration data and SYS-008 providing execution, timing and power supervision. Safety-relevant behavior is treated as ASIL A (illustrative) and convenience/diagnostic/config aspects as QM, consistent with the requirement rationale.

## ID Schema

- **System Component**: `SYS-NNN` - sequential identifier for each component.
- **Parent Requirements**: comma-separated `REQ-NNN` list per component (many-to-many); category requirements keep their prefix (`REQ-NF-NNN`, `REQ-IF-NNN`, `REQ-CN-NNN`).
- Example: `SYS-003` with parent requirements `REQ-001, REQ-003, REQ-004, REQ-008, REQ-009, REQ-010` satisfies all listed requirements.

## Dependency View (IEEE 1016 5.2)

| Source | Target | Relationship | Failure Impact |
|--------|--------|--------------|----------------|
| SYS-001 | SYS-003 | Writes | No normalized switch state; SYS-003 holds OFF and SYS-006 treats the switch path as faulty |
| SYS-001 | SYS-006 | Writes | Switch fault event delayed or lost; the 50 ms timeout in SYS-008 raises the fault instead |
| SYS-002 | SYS-003 | Writes | No valid darkness condition; auto activation blocked and manual fallback applies |
| SYS-002 | SYS-006 | Writes | Sensor fault event not aggregated; DTC delay and missing fault telltale |
| SYS-003 | SYS-004 | Calls | Lamp mode request not sent; outputs follow the last safe mode and the driver times out |
| SYS-003 | SYS-007 | Writes | Status snapshot not updated; freeze-frame data incomplete for the next DTC |
| SYS-004 | SYS-005 | Writes | Driver feedback mapping missing; lamp failure cannot be correlated with the command |
| SYS-005 | SYS-006 | Writes | Driver/lamp faults not aggregated; limp-home and DTC handling degraded |
| SYS-006 | SYS-003 | Calls | Fault override not applied; SYS-003 may keep an unsafe mode (mitigated by local guards) |
| SYS-007 | SYS-004 | Writes | Fault indication request missing; telltale fault state not shown until next cycle |
| SYS-008 | SYS-003 | Writes | READY/power/timing events missing; SYS-003 holds OFF (safe default) |
| SYS-008 | SYS-004 | Calls | 10 ms execution tick or E2E supervision missing; outputs fall back to OFF and warning |
| SYS-008 | SYS-006 | Writes | Supervisory fault events not forwarded; local watchdog reset covers the stall |

### Dependency Diagram

```mermaid
flowchart LR
    S1["SYS-001 Switch Input Monitor"]
    S2["SYS-002 Ambient Light Conditioner"]
    S3["SYS-003 Lighting State Arbiter"]
    S4["SYS-004 Lamp Command and Telltale Output"]
    S5["SYS-005 Driver Monitor and Lamp Diagnostics"]
    S6["SYS-006 Fault Manager and Degradation Controller"]
    S7["SYS-007 Diagnostics DTC and Configuration Manager"]
    S8["SYS-008 Execution Timing and Power Supervisor"]
    S1 --> S3
    S1 --> S6
    S2 --> S3
    S2 --> S6
    S3 --> S4
    S3 --> S7
    S4 --> S5
    S5 --> S6
    S6 --> S3
    S7 --> S4
    S8 --> S3
    S8 --> S4
    S8 --> S6
```

## Interface View (IEEE 1016 5.3)

### External Interfaces

| Component | Interface Name | Protocol | Input | Output | Error Handling |
|-----------|----------------|----------|-------|--------|----------------|
| SYS-001 | Light switch input (`LightSwitchSts`) | LIN 2.2A (ISO 17987) / body CAN | Switch position enum, rolling counter, CRC, validity; 20 ms period (illustrative) | Normalized switch state and validity | CRC/counter/range reject; 50 ms timeout (illustrative) raises a switch fault event |
| SYS-002 | Rain/light sensor input (`RlsAmbientLight`) | LIN 2.2A (ISO 17987) | Ambient lux 0 to 200000 lux, status, rolling counter, CRC; 20 ms period (illustrative) | Filtered lux, darkness state, sensor fault event | 0xFFFF/range/CRC reject; 60 ms timeout (illustrative) stores DTC B1A01 (illustrative) |
| SYS-004 | Lighting driver command/feedback (`BcmLampModeReq`, `BcmAutoLightReq`, `LampStateReport`, `LampChFeedback`) | CAN FD (ISO 11898-2) or LIN variant through Com/RTE | Mode requests and feedback, E2E protected, 20 ms cycle, 100 ms timeout (illustrative) | Lamp commands to driver; applied state and diagnostics to SYS-005 | E2E reject; timeout leads to fail-safe driver state and DTC B1A02 (illustrative) |
| SYS-004 | Telltale and status output (`LowBeamTelltaleSts`) | Body CAN FD, 500 kbit/s | Lamp/telltale request and status, 20 ms cycle (illustrative) | Cluster telltale request and status acknowledgement monitoring | Missing acknowledgement > 200 ms (illustrative) is detected and logged |
| SYS-008 | Power supply and power mode | Hardwired KL15/KL30 and CAN power-mode frame | 9 V to 16 V supply, READY/sleep/wake signals, voltage class | Power-mode state, task reset, voltage fault event | Below 9 V or not READY -> orderly output off/reset; over-voltage reported to SYS-006 |

### Internal Interfaces

| Source | Target | Interface Name | Protocol | Data Format | Error Handling |
|--------|--------|----------------|----------|-------------|----------------|
| SYS-001 | SYS-003 | `NormalizedSwitchState` | RTE sender-receiver | Enum OFF/AUTO/POSITION/LOW_BEAM/HIGH_BEAM/FLASH + validity + timestamp | Invalid flag forwarded to SYS-006; SYS-003 treats switch as unavailable |
| SYS-002 | SYS-003 | `AmbientLightCondition` | RTE sender-receiver | Filtered lux (uint32), darkness boolean, confidence, filter state | Invalid -> darkness false and fault event |
| SYS-002 | SYS-006 | `SensorFaultEvent` | RTE event | Fault code (B1A00/B1A01, illustrative), reason, timestamp | Queued event; duplicate suppression by SYS-006 |
| SYS-005 | SYS-006 | `LampHealthStatus` | RTE sender-receiver | Per-channel health, fault flags, retry counter, driver temperature | Fault flags aggregated; missing update treated as stale |
| SYS-006 | SYS-003 | `FaultOverride` | RTE client-server | Fault active boolean, fallback mode (OFF/POSITION), reason code | Forces FAULT state; SYS-003 applies local guard when stale |
| SYS-003 | SYS-004 | `LampModeRequest` | RTE sender-receiver | Mode enum, channel mask, telltale request, request counter | Rejected when invalid; SYS-004 outputs safe state |
| SYS-004 | SYS-005 | `LampCommandMirror` | RTE sender-receiver | Requested channel states, command counter, timestamp | Used to correlate feedback with command |
| SYS-008 | SYS-003 | `TimingPowerStatus` | RTE sender-receiver | 10 ms tick counter, READY boolean, voltage class, sleep flag | Defaults to not READY on timeout |
| SYS-003 | SYS-007 | `LightingStatusSnapshot` | RTE sender-receiver | State, ambient lux, switch state, active channels, fault override | Best-effort snapshot for freeze-frame data |
| SYS-007 | SYS-004 | `FaultIndicationRequest` | RTE sender-receiver | DTC active flag, telltale fault flag, DTC code | Fault flag persists until healing and clear policy |

## Data Design View (IEEE 1016 5.4)

| Entity | Component | Storage | Protection at Rest | Protection in Transit | Retention |
|--------|-----------|---------|--------------------|-----------------------|-----------|
| LightSwitchState | SYS-001 | In-memory (RTE) | RAM CRC in safety build | E2E CRC and rolling counter (LIN/CAN) | Volatile, overwritten every 20 ms |
| AmbientLuxFiltered | SYS-002 | In-memory | RAM CRC / redundant copy for ASIL A path | LIN CRC, counter and range check | Volatile, reset on power loss |
| LightingState | SYS-003 | In-memory | Duplicated state plus program-flow check | Internal RTE only | Volatile, initialized to OFF |
| LampCommandFrame | SYS-004 | In-memory transmit buffer | RAM CRC | AUTOSAR E2E CRC, counter and Data ID | Volatile, 20 ms cycle |
| LampHealthStatus | SYS-005 | In-memory | RAM CRC | Driver feedback E2E | Volatile plus DTC event |
| FaultRecord | SYS-006 | In-memory event queue | RAM CRC | Internal RTE | Volatile until stored as DTC |
| DtcEntry and Snapshot | SYS-007 | NvM block (non-volatile) | CRC, redundant block copy, access control | UDS session and security access | Persistent until 0x14 clear or aging |
| CalibrationBlock | SYS-007 | NvM block | CRC, digital signature, version | Signed package over UDS/OTA; TLS to backend | Persistent; factory default retained in ROM |
| PowerTimingState | SYS-008 | In-memory | RAM CRC | Internal RTE | Volatile |
| SecurityEventLog | SYS-007 | NvM ring buffer | CRC and write-once sequence number | Internal RTE; TLS for backend upload | Ring buffer retained per OEM retention policy |

### Freedom from Interference

| Component | Safety Integrity Level | Isolation Mechanism | Verification Method |
|-----------|------------------------|---------------------|---------------------|
| SYS-001 | ASIL A (illustrative) | Memory partition, E2E-checked input, validity gating | Fault injection and unit tests |
| SYS-002 | ASIL A (illustrative) | Memory partition, redundant plausibility checks, range guards | Fault injection and unit tests |
| SYS-003 | ASIL A (illustrative) | Memory partition, duplicated state, program-flow monitor | State transition and fault injection tests |
| SYS-004 | ASIL A (illustrative) | Memory partition, E2E on output frames, safe default outputs | Interface and fault injection tests |
| SYS-005 | ASIL A (illustrative) | Memory partition, feedback range checks, debounced fault confirm | Driver fault injection tests |
| SYS-006 | ASIL A (illustrative) | Memory partition, independent fault aggregation and override | System fault injection tests |
| SYS-007 | QM (diagnostics/config); DTC data used by ASIL A reactions | Memory partition, CRC-protected NvM, access control | Unit, interface and diagnostic tests |
| SYS-008 | ASIL A (illustrative) for timing/power supervision | Watchdog, program-flow monitor, timing protection | Timing, watchdog and power tests |

### Restricted Complexity

| Component | Complexity Metric | Value | Threshold | Status |
|-----------|-------------------|-------|-----------|--------|
| SYS-001 | States / branches per function | 6 switch states, 1 timeout branch | <= 10 per function (illustrative) | Pass |
| SYS-002 | Filter and fault counters | 4 counters, 2 threshold sets | <= 10 per function (illustrative) | Pass |
| SYS-003 | States in lighting state machine | 5 states / 14 transitions | <= 8 states, <= 20 transitions (illustrative) | Pass |
| SYS-004 | Channel mapping table | 6 channels x 5 modes | Static table (illustrative) | Pass |
| SYS-005 | Fault classes | 5 driver fault classes | <= 8 (illustrative) | Pass |
| SYS-006 | Fault sources | 4 sources / 3 severity levels | <= 8 (illustrative) | Pass |
| SYS-007 | DTC entries | 8 DTC slots | <= 16 (illustrative) | Pass |
| SYS-008 | Supervised timers | 6 timers | <= 10 (illustrative) | Pass |

## Operational States

| State | Description | Entry Conditions | Exit Conditions |
|-------|-------------|------------------|-----------------|
| OFF | Exterior lamps off; vehicle not READY, switch OFF or automatic function disabled | Power mode not READY or switch in OFF | READY with switch in AUTO, POSITION or LOW_BEAM |
| POSITION | Position/tail lamps only; manual POSITION or AUTO fallback while degraded | Switch moved to POSITION or fault fallback active in AUTO | Switch change, READY transition or darkness/DRL request in AUTO |
| DRL | Daytime running lamps active in READY with bright ambient light | READY, switch AUTO, valid bright ambient light | Valid darkness after debounce, not READY, or active fault |
| LOW_BEAM | Low beam and position lamps on, DRL off or dimmed, low-beam telltale on | READY, switch AUTO with valid darkness after OFF delay expiry or manual LOW_BEAM | Bright ambient after OFF delay, manual switch change, not READY, or active fault |
| FAULT | Degraded operation with active sensor, communication or driver fault; manual fallback; DTC stored | Any active sensor, communication or lighting-driver fault | Fault cause absent, valid frames received for 5 s (illustrative) and driver healthy |

```mermaid
stateDiagram-v2
    [*] --> OFF
    OFF --> POSITION : switch_position
    OFF --> DRL : ready_auto_bright
    OFF --> LOW_BEAM : ready_auto_dark
    POSITION --> DRL : ready_auto_bright
    POSITION --> LOW_BEAM : ready_auto_dark
    POSITION --> OFF : switch_off_or_not_ready
    DRL --> LOW_BEAM : ready_auto_darkness
    DRL --> POSITION : auto_fault_fallback
    DRL --> OFF : switch_off_or_not_ready
    LOW_BEAM --> DRL : bright_after_off_delay
    LOW_BEAM --> POSITION : auto_fault_fallback
    LOW_BEAM --> OFF : switch_off_or_not_ready
    POSITION --> FAULT : sensor_comm_or_driver_fault
    DRL --> FAULT : sensor_comm_or_driver_fault
    LOW_BEAM --> FAULT : sensor_comm_or_driver_fault
    OFF --> FAULT : sensor_comm_or_driver_fault
    FAULT --> POSITION : fault_active_manual_fallback
    FAULT --> OFF : switch_off_or_not_ready
    FAULT --> DRL : healed_ready_bright
    FAULT --> LOW_BEAM : healed_ready_dark
```

## Decomposition View (IEEE 1016 5.1)

| SYS ID | Name | Description | Parent Requirements | Type |
|--------|------|-------------|---------------------|------|
| SYS-001 | Switch Input and Plausibility Monitor | Acquires `LightSwitchSts` frames, validates E2E and timeout, decodes the switch position and reports switch faults | REQ-IF-001, REQ-009, REQ-CN-002 | Subsystem |
| SYS-002 | Ambient Light Conditioner and Sensor Fault Detector | Acquires `RlsAmbientLight` frames, validates range/CRC/status, applies debounce, hysteresis and tunnel logic, and classifies invalid, short/open, stuck and implausible sensor faults | REQ-001, REQ-004, REQ-005, REQ-IF-002 | Subsystem |
| SYS-003 | Lighting State Arbiter | Maintains OFF/POSITION/DRL/LOW_BEAM/FAULT lighting states and arbitrates manual switch requests, AUTO activation, READY gating, fault overrides and recovery | REQ-001, REQ-003, REQ-004, REQ-008, REQ-009, REQ-010 | Subsystem |
| SYS-004 | Lamp Command and Telltale Output | Maps the active lighting state to per-channel lamp requests for SWC-LIGHT-BEAM and publishes the telltale/status frame on the body CAN bus | REQ-001, REQ-002, REQ-003, REQ-IF-003, REQ-IF-004, REQ-CN-001 | Subsystem |
| SYS-005 | Lighting Driver Monitor and Lamp Diagnostics | Receives driver feedback and diagnostics, detects open/short and bulb/LED failures, manages retry/cooldown and reports lamp health | REQ-007, REQ-011, REQ-IF-003, REQ-CN-002 | Subsystem |
| SYS-006 | Fault Manager and Degradation Controller | Aggregates sensor, communication and driver faults, enforces the FAULT state and manual fallback policy, gates recovery and applies safety mechanisms | REQ-005, REQ-006, REQ-007, REQ-008, REQ-NF-003, REQ-CN-003 | Subsystem |
| SYS-007 | Diagnostics, DTC and Configuration Manager | Owns DTC memory, freeze-frame snapshots, UDS 0x19/0x14/0x22 services, validated calibration/OTA configuration, security event logs and cyber controls | REQ-012, REQ-013, REQ-IF-004, REQ-CN-004 | Service |
| SYS-008 | Execution, Timing and Power Supervisor | Provides 10 ms cyclic scheduling and timing supervision, watchdog and E2E supervision, READY/sleep/wake handling, supply-voltage supervision and security event forwarding | REQ-006, REQ-010, REQ-NF-001, REQ-NF-002, REQ-NF-004 | Service |

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total System Components (SYS) | 8 (8 active, 0 deprecated, 0 suspect) |
| Total Parent Requirements Covered | 25 / 25 (100%) (active items only) |
| Components per Type | Subsystem: 6 \| Module: 0 \| Service: 2 \| Library: 0 |
| **Forward Coverage (REQ->SYS)** | **100%** |

## Derived Requirements

None - all components trace to existing requirements.

## Glossary

| Term | Definition |
|------|------------|
| Arbitration | Selection of the active lighting mode from manual switch, AUTO condition and fault override inputs. |
| E2E | AUTOSAR End-to-End protection (CRC, rolling counter, Data ID). |
| Freeze frame | Snapshot of relevant signals stored with a DTC when a fault is confirmed. |
| Lamp mode request | BCM-to-lighting-driver message requesting exterior lamp channels and modes. |
| Plausibility | Range, rate-of-change and stuck-value checks on sensor inputs. |
| READY | Vehicle power mode in which propulsion and body functions are fully operational. |
| Tunnel bridge | Timer that holds low beam during short bright spikes before the OFF delay starts. |
