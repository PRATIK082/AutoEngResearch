---
id: DE-ECU-XXX
title: "ECU Profile — <Controller name>"
type: architecture-reference
summary: "Physical and software boundary, responsibilities, interfaces, timing, diagnostics and lifecycle."
layer: system-architecture
tags: []
platform: []
status: draft
confidence: illustrative
related: []
last_reviewed: "YYYY-MM-DD"
---

# ECU Profile — <Controller name>

## 1. Identity and scope
- ECU name/type:
- Domain(s):
- Vehicle/platform applicability:
- Supplier/owner role:
- ECU variant/hardware revision:
- Included/excluded responsibilities:

## 2. Functions and ownership

| Function ID | Function | Primary/secondary owner | Safety/security relevance | Degraded behaviour |
|---|---|---|---|---|
| | | | | |

## 3. Hardware architecture
- MCU/MPU/SoC and core configuration:
- Safety island / lockstep / safety mechanisms:
- Clock, reset, watchdog, PMIC:
- RAM / flash / NVM:
- Sensor inputs:
- Actuator outputs / driver stages:
- Network transceivers / PHY:
- Power, thermal, EMC, connector and pin constraints:

## 4. Software architecture

| Layer | Component / responsibility | Platform | Version / configuration |
|---|---|---|---|
| Boot / secure boot | | | |
| OS / scheduler | | | |
| BSW / MCAL / drivers | | | |
| RTE / middleware / IPC | | | |
| Application SWCs / services | | | |
| Diagnostics / security | | | |
| Update / recovery | | | |

## 5. Interfaces

| Interface ID | Direction | Producer/consumer | Transport | Data contract | Timing/timeout |
|---|---|---|---|---|---|
| | | | | | |

## 6. Timing and resource budgets
- Task/process schedule:
- End-to-end latency:
- CPU/memory:
- Network load:
- Startup/shutdown:
- Thermal budget:
- Worst-case assumptions and evidence:

## 7. ECU states and power modes
Describe startup, run, degraded, shutdown, sleep, wake, programming, recovery and reset. Include wake sources and retained state.

## 8. Diagnostics and safety/security
- Diagnostic services/sessions:
- DTC/event ownership:
- Watchdog/health monitoring:
- Fault detection/reaction:
- HARA/TARA links:
- Secure boot/key/access policy:
- Freedom-from-interference evidence, if relevant:

## 9. Build, calibration and update
- Compiler/toolchain/build configuration:
- Generated artefacts:
- Calibration/data sets:
- Variant coding:
- Flash/OTA packaging:
- Compatibility/rollback:
- Manufacturing/service replacement:

## 10. Verification and change impact
- Unit/integration/SIL/HIL/vehicle tests:
- Coverage and fault injection:
- Hardware revisions and variants:
- Related feature records, requirements and interfaces:
- Related problem records:
- Open risks/questions:
- Sources and review date:
