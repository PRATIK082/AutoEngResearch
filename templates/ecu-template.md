# ECU-<DOMAIN>-<CODE>: <ECU Name>

<!-- Template: templates/ecu-template.md -->

## 1. Role and Scope

What the ECU controls, its boundary, and which vehicle features depend on it. State the ECU ID and the primary domain.

## 2. Variants and Hardware Baseline

| Variant | Microcontroller / SoC | Memory | Safety | Typical Use |
|---|---|---|---|---|
| <variant> | <MCU class, e.g. Arm Cortex-M7 lockstep> | <Flash/RAM class> | <ASIL> | <configuration> |

Describe power supply (e.g. KL30/KL15), wake sources, transceivers (CAN FD, LIN, Ethernet), and low-power modes.

## 3. Inputs, Outputs, and Network Interfaces

| Interface | Type | Signals / Services | Counterpart | Notes |
|---|---|---|---|---|
| CAN FD | Bus | <signal> | <ECU> | <cycle, timeout> |
| LIN | Sub-bus | <frame> | <sensor/actuator> | <schedule> |
| HS/LVDS / private | Point-to-point | <signal> | <device> | <purpose> |

## 4. Software Architecture Overview

- Runtime: Classic AUTOSAR / Adaptive AUTOSAR / RTOS / bare-metal
- Application SWCs: <list with links to `swcs/*.md`>
- Scheduling: <task priorities, periods, interruption model>

```mermaid
flowchart LR
    subgraph ECU["<ECU Name>"]
        SWC1["SWC A"]
        SWC2["SWC B"]
        SWC1 --> SWC2
    end
    IN["Inputs"] --> SWC1
    SWC2 --> OUT["Outputs"]
```

## 5. Power Modes, Startup, and Shutdown

Describe power modes (off, standby, run, sleep), wake sources, boot time target, shutdown sequence, and quiescent current considerations. Label estimates as illustrative.

## 6. Safety and Security

- Safety goals / ASIL context, safe state, watchdog and lockstep strategy, fault reaction times.
- Security: secure boot, secure diagnostics, access control, message authentication where used.

## 7. Diagnostics and Update

UDS services supported (0x10, 0x22, 0x2E, 0x31, 0x19, 0x27, ...), DTC classes, flash/OTA update path, rollback.

## 8. SWC Inventory and Traceability

| SWC | Responsibility | Key Requirements | Linked Body Requirements |
|---|---|---|---|
| SWC-... | ... | REQ-... | REQ-BODY-... |

## 9. Open Questions

- ...

## 10. References and Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| ... | [source](https://example.com) | accessed 2026-12-25 |
