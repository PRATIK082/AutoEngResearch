# ECU-BD-IL Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-il.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-il.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-IL-001` | Interior-lighting domain intent: courtesy, reading, welcome fade, ambient theming, battery rundown, µA sleep across `VAR-*` | `ATP-IL-001` (Acceptance Test Plan) | Vehicle-level customer acceptance of courtesy, fade and rundown behaviour | `REQ-IL-FN-001`..`003`, `REQ-BODY-INT-004` | **Status**: Approved |
| `SYS.1` | `SYS1-IL-001` | Vehicle functional goals and hazard review: entry/exit visibility, dark-adaptation glare SOTIF, no flat battery from lamp-on | `ATP-IL-002` (Vehicle Acceptance) | HARA/SOTIF review, night vehicle evaluation, 72 h parked-drain witness | `REQ-IL-SF-001`, `REQ-BODY-INT-001` | **Status**: Approved |
| `SYS.2` | `SYS2-IL-001` | Allocation to `ZCU-FL`/`ZCU-RL`, CAN FD + LIN + PWM, wake/sleep timing, SecOC/E2EXf, G2 + G4 gates | `STP-IL-001` (System Test Plan) | HIL network fault injection, rundown timer, crank dip, sleep/wake trace | `REQ-IL-PT-001`, `REQ-IL-IF-001`, `REQ-IL-SE-001` | **Status**: Approved |
| `HAZ` | `HAZ-IL-001` | HARA / FTA / SOTIF analysis of unintended interior glare, thermal overload of lamp driver and blocked egress *(assumption)* | `ATP-IL-003` (Safety/SOTIF Acceptance) | Confirm QM allocation or escalate if OEM HARA assigns ASIL A; verify safe-off | `REQ-IL-SF-001`..`003`, `HAZ-BD-001` | **Status**: Approved |
| `HWE` | `HWE-IL-001` | High-side PWM channels, current/temperature sense, LIN/CAN FD transceivers, SBC watchdog, ISO 16750-2 / LV 124 | `STP-IL-002` (Hardware Integration Test) | Bench electrical stress, E-19/E-22, PWM idle state, thermal derate | `REQ-IL-EN-001`..`003`, `REQ-BODY-INT-006` | **Status**: Approved |
| `SWE.1` | `SWE1-IL-001` | Software requirements: SecOC/E2E rejection, fade precedence, rundown timeout, safe outputs on reset, `0x27`/`0x29` diagnostic gate | `ITP-IL-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, rundown and diagnostic negative tests | `REQ-IL-SF-002`, `REQ-IL-SE-002`, `REQ-IL-FN-003` | **Status**: Approved |
| `SWE.2` | `SWE2-IL-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 10/20 ms runnable scheduling, BSW `Com`/`PduR`/`SecOC`/`E2EXf`/`Dcm`/`Dem`/`NvM`/`LinSM` mapping [Ref 4] | `ITP-IL-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-IL-PT-002`, `REQ-IL-DI-002`, `REQ-IL-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-IL-001` | Module/detailed design: per-SWC fade tables, state machines, plausibility, bounded loop and error return codes | `UTP-IL-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-IL-DI-003`, `REQ-IL-CF-003`, `REQ-IL-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-IL-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted enable word, explicit PWM idle init, Dem call | `UTP-IL-002` (Unit Verification Report) | Static analysis, object-code and compiler check | `REQ-IL-SF-002`, `REQ-IL-SE-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-IL-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-IL-001`/`002`, `HAZ-IL-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-IL-001`, `STP-IL-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-IL-001` | HARA / FTA / SOTIF for glare, thermal and rundown | Feeds `SYS1-IL-001` goals and `SYS2-IL-001` TSRs | ISO 26262 / ISO 21448 review | **Status**: Approved |
| `ARCH-IL-001`, `ITP-IL-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-IL-001`, `UTP-IL-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-IL-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HAZ` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

**Implements**: `REQ-IL-FN-001` → `SWE1-IL-001` → `ARCH-IL-001` → `MOD-IL-001` → `SWE4-IL-001`, verified by `ATP-IL-001` / `ITP-IL-001` / `UTP-IL-001`. **Implements**: `REQ-IL-SE-002` → `SWE1-IL-001` → `ITP-IL-001` UDS negative tests.

### 4.3 Diagram — global operating-mode state machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "WAKE_QUALIFY" as WAKE_QUALIFY
  state "COURTESY_ON" as COURTESY_ON
  state "FADE_OUT" as FADE_OUT
  state "WELCOME_ACTIVE" as WELCOME_ACTIVE
  state "SHED" as SHED
  state "DIAG_OVERRIDE" as DIAG_OVERRIDE
  state "SAFE_OFF" as SAFE_OFF
  [*] --> SLEEP
  SLEEP --> WAKE_QUALIFY: "LIN pulse or unlock or ajar or CAN wake"
  WAKE_QUALIFY --> COURTESY_ON: "E2E and SecOC OK and power mode valid"
  WAKE_QUALIFY --> SAFE_OFF: "NVM CRC invalid or supply out of range"
  COURTESY_ON --> FADE_OUT: "Exit timer expired and no reading request"
  FADE_OUT --> COURTESY_ON: "Door reopen or reading demand"
  COURTESY_ON --> WELCOME_ACTIVE: "Authenticated approach event"
  WELCOME_ACTIVE --> FADE_OUT: "Timeout or lock or speed above 5 km/h"
  COURTESY_ON --> SHED: "ShedCommand cold crank or rundown timer"
  WELCOME_ACTIVE --> SHED: "ShedCommand"
  SHED --> SAFE_OFF: "Supply below undervoltage threshold"
  SHED --> FADE_OUT: "Supply recovered and new request"
  COURTESY_ON --> DIAG_OVERRIDE: "0x27 or 0x29 session and standstill"
  DIAG_OVERRIDE --> SAFE_OFF: "Session timeout or 0x3E loss"
  FADE_OUT --> SLEEP: "All requests released and LIN go-to-sleep"
  SAFE_OFF --> WAKE_QUALIFY: "Fault cleared and valid wake"
```

Traces: `REQ-IL-FN-001`..`003`, `REQ-IL-PT-001`, `REQ-IL-SF-002`.

### 4.4 Diagram — global courtesy, shed and diagnostic interaction

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "ECU-EN-PWR" as PWR
  participant "SWC-IL-WELCOME" as WEL
  participant "SWC-IL-DIM" as DIM
  participant "SWC-IL-DIAG" as DIAG
  participant "Dem and Dcm" as DEM
  participant "LIN RGB Node" as RGB
  BCM->>DIM: "UnlockState and DoorAjar CAN FD with E2E and SecOC"
  DIM->>WEL: "Authenticated approach event"
  WEL->>DIM: "WelcomeScene with fade profile"
  DIM->>RGB: "LIN RGB intensity and fade frame with counter"
  RGB-->>DIAG: "RGB status response"
  PWR->>DIM: "ShedCommand cold crank"
  DIM->>RGB: "Shed ambient zone to low-brightness scene"
  DIM->>DIAG: "Output current and temperature sample"
  DIAG->>DEM: "Dem_SetEventStatus on short or LIN timeout"
  DIM->>DEM: "UDS 0x22 DID readback"
```

Traces: `REQ-BODY-INT-001`, `REQ-BODY-INT-005`, `REQ-BODY-INT-007`, `REQ-IL-DI-001`.

---
