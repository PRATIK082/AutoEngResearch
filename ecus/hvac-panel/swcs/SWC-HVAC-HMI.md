# SWC-HVAC-HMI: Panel Display, Encoder and Backlighting

**SWC ID:** SWC-HVAC-HMI
**ECU:** `ECU-BODY-HVAC` ([README](../README.md), [architecture](../architecture.md))
**Status:** Draft (2026-12-26)
**Sources accessed:** 2026-12-25, 2026-12-26

## 1. Purpose and Responsibilities

`SWC-HVAC-HMI` is the user-facing front panel software component of `ECU-BODY-HVAC`. It scans the rotary encoder and button matrix, debounces and plausibility-checks user inputs, renders the climate display and symbols, controls dimmable backlighting, enforces the rear-zone control lock, displays remote preconditioning status and diagnostic telltales, and transmits `HmiCmd` and `PanelStatus` frames with rolling counter and checksum. It does **not** compute AUTO control law or store DTCs; those belong to [SWC-HVAC-CTRL](SWC-HVAC-CTRL.md) and [SWC-HVAC-DIAG](SWC-HVAC-DIAG.md). All timing and brightness values are **(illustrative)**.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| `P_Encoder` | `QuadratureType` (`IF-HVAC-HMI-001`) | MCAL / GPT capture | Event (5 ms scan) | Two-channel quadrature; invalid transition detection |
| `P_Buttons` | `ButtonMatrixType` (`IF-HVAC-HMI-001`) | MCAL / DIO | 5 ms | AUTO, A/C, mode, blower, front/rear DEFROST, recirc, rear lock |
| `P_AmbientLight` | `AmbientLuxType` (`IF-HVAC-HMI-002`) | MCAL / ADC | 50 ms | Backlight dimming input |
| `P_HvacStatus` | `HvacStatusType` | [SWC-HVAC-CTRL](SWC-HVAC-CTRL.md) via RTE | 100 ms | Setpoint, mode, blower, recirculation, rear-lock state, preconditioning status |
| `P_WarnReq` | `WarnReqType` | [SWC-HVAC-CTRL](SWC-HVAC-CTRL.md) / [SWC-HVAC-DIAG](SWC-HVAC-DIAG.md) | 100 ms / event | Climate/visibility fault telltale |
| `P_DiagAuth` | `DiagAuthType` (`IF-HVAC-DIAG-001`) | [SWC-HVAC-DIAG](SWC-HVAC-DIAG.md) | Event | Secured diagnostic actuator-test indication |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| `P_HmiRequest` | `HmiRequestType` (`IF-HVAC-HMI-003`) | [SWC-HVAC-CTRL](SWC-HVAC-CTRL.md) via RTE | Event / 100 ms | Sequence counter and validity flag |
| `P_HmiCmd` | `HmiCmdFrameType` (`IF-HVAC-HMI-003`) | BCM / HVAC controller via LIN | 100 ms + event, 1 s heartbeat | 4-bit rolling counter + checksum (illustrative) |
| `P_PanelStatus` | `PanelStatusFrameType` (`IF-HVAC-HMI-003`) | BCM | 500 ms | Panel health, display/encoder status, rear-lock switch |
| `P_DisplayCmd` | `DisplayCmdType` (`IF-HVAC-HMI-002`) | Display driver via SPI | 50-100 ms | Safe default: blank display and telltale on display fault |
| `P_BacklightCmd` | `BacklightCmdType` (`IF-HVAC-HMI-002`) | Backlight PWM driver | 50 ms | Safe default: off in `SLEEP`, minimum safe visibility in `DEGRADED` |

## 3. Internal Behaviour and State Machine

`Hmi_Scan` runs every 5 ms with 20-50 ms debounce (illustrative) and a stuck-input timer (illustrative 30 s). Quadrature encoder steps are accumulated into a bounded setpoint delta with acceleration for fast rotation. `Display_Update` runs at 50 ms and renders setpoints, ambient temperature, mode/blower/AUTO/DEFROST/recirculation/rear-lock icons and warning telltales. Backlight dimming follows ambient lux with hysteresis and is off in `SLEEP`; display or encoder internal failure latches a panel fault and reports `B1D49-96` (illustrative) while keeping safe manual control available.

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Active: display init OK
    Init --> PanelFault: display init failed
    Active --> Dimmed: ambient light low
    Dimmed --> Active: ambient light high
    Active --> RearLocked: rear control lock on
    RearLocked --> Active: rear control lock off
    Active --> WakeLit: panel activity
    WakeLit --> Active: inactivity timeout
    Active --> PanelFault: encoder or display fault
    RearLocked --> PanelFault: encoder or display fault
    PanelFault --> Active: fault healed and ignition cycle
    Active --> Sleep: inactivity timeout
    Sleep --> Active: panel or bus wake
```

## 4. Sequence Diagram

`SCN-HVAC-HMI-001` and `SCN-BODY-CLI-001` illustrate setpoint adjustment, rear-control lock and display update.

```mermaid
sequenceDiagram
    participant DRV as Driver
    participant HMI as SWC-HVAC-HMI
    participant CTRL as SWC-HVAC-CTRL
    participant BUS as LIN BCM Master
    DRV->>HMI: Rotate setpoint encoder
    HMI->>HMI: Debounce and quadrature check
    HMI->>CTRL: HmiRequest with counter
    HMI->>BUS: HmiCmd frame with rolling counter
    CTRL-->>HMI: HvacStatus setpoint and mode
    HMI->>DRV: Display updated setpoint
    DRV->>HMI: Press rear-control lock
    HMI->>BUS: PanelStatus rear lock active
    HMI->>DRV: Show rear-lock icon
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| `UC-HVAC-HMI-001` | Driver turns encoder or presses a panel button | Debounce, plausibility check, build `HmiRequest` and `HmiCmd`, update display | Panel intent sent to `SWC-HVAC-CTRL` and LIN bus within 200 ms (illustrative) |
| `UC-HVAC-HMI-002` | Ambient light changes or panel idle timeout | Adjust backlight PWM with hysteresis, enter sleep after inactivity timeout (illustrative 10 s) | Backlight off in sleep; wake illumination on next input |
| `UC-HVAC-HMI-003` | Authenticated preconditioning session active | Render reservation/status icon from `HvacStatus` | Driver sees preconditioning state without waking full infotainment |
| `UC-HVAC-HMI-004` | Diagnostic actuator-test session | Show test-mode indication only while `DiagAuth` is valid | Indication cleared when session ends |

## 6. Requirements

| ID | Requirement | ASIL (illustrative) | Verification | Scenarios |
|---|---|---|---|---|
| `REQ-HVAC-HMI-001` | The SWC shall scan encoder and buttons every 5 ms, debounce 20-50 ms (illustrative), and detect stuck inputs and quadrature transition errors. | QM | SIL / Bench bounce test | `SCN-HVAC-HMI-001`; `SCN-BODY-CLI-001` |
| `REQ-HVAC-HMI-002` | The SWC shall display setpoint, ambient temperature, blower level, air-distribution mode, AUTO, DEFROST, recirculation and rear-lock icons from `HvacStatus`. | QM | HIL display check | `SCN-HVAC-HMI-001`; `SCN-BODY-CLI-001` |
| `REQ-HVAC-HMI-003` | The SWC shall transmit `HmiCmd` with rolling counter and checksum at 100 ms plus event and send a valid `PanelStatus` heartbeat within 1 s (illustrative). | QM | LIN conformance / HIL | `SCN-HVAC-HMI-003`; `SCN-BODY-CLI-004` |
| `REQ-HVAC-HMI-004` | The SWC shall display climate and visibility warning telltales when `WarnReq` is active, including blower/flap fault and invalid pressure warnings. | ASIL A telltale (illustrative) | HIL telltale test | `SCN-HVAC-HMI-004`; `SCN-BODY-CLI-003` |
| `REQ-HVAC-HMI-005` | The SWC shall enforce the front-panel rear-control lock, reject rear panel inputs while locked and show the lock indication. | QM | HIL rear-panel test | `SCN-HVAC-HMI-002`; `SCN-BODY-CLI-001` |
| `REQ-HVAC-HMI-006` | The SWC shall display authenticated remote preconditioning status and reservation information from `HvacStatus`. | QM | HIL status test | `UC-HVAC-HMI-003`; `SCN-BODY-CLI-005` |
| `REQ-HVAC-HMI-007` | The SWC shall dim backlighting according to ambient light with hysteresis, provide wake illumination and turn backlight off in `SLEEP`. | QM | Bench lux sweep / Sleep-current | `UC-HVAC-HMI-002`; `SCN-BODY-CLI-001` |
| `REQ-HVAC-HMI-008` | On display or encoder failure the SWC shall keep safe manual defaults available, flag the fault to `SWC-HVAC-DIAG` and support `B1D49-96` (illustrative). | QM | HIL display/encoder fault injection | `SCN-HVAC-HMI-004`; `SCN-BODY-CLI-004` |
| `REQ-HVAC-HMI-009` | The SWC shall wake on local panel activity and enter sleep after the calibrated inactivity timeout when no wake frame is present. | QM | Bench wake/sleep timing | `UC-HVAC-HMI-002` |
| `REQ-HVAC-HMI-010` | The SWC shall show diagnostic actuator-test mode only while `DiagAuth` indicates an authorised secured session. | QM | HIL UDS session matrix | `SCN-HVAC-HMI-004`; `SCN-BODY-CLI-003` |

**Local scenarios:**

| Scenario ID | Title | Preconditions / Trigger | Expected Behavior | Fault Injection / Recovery |
|---|---|---|---|---|
| `SCN-HVAC-HMI-001` | Setpoint adjustment and display sync | Vehicle READY, AUTO active, display nominal | Encoder step updates setpoint, `HmiCmd` and display within 200 ms (illustrative) | Switch bounce ignored after debounce; recovery automatic |
| `SCN-HVAC-HMI-002` | Rear-control lock rejection | Front panel rear lock activated | Rear buttons ignored, lock icon shown | Release lock restores rear input within 500 ms (illustrative) |
| `SCN-HVAC-HMI-003` | Panel LIN frame loss supervision | Panel frames transmitted at 100 ms | `PanelStatus` heartbeat 1 s | Suppress LIN frames: `U0164-87` stored upstream, warning shown; restore after 2 valid cycles |
| `SCN-HVAC-HMI-004` | Display fault and warning telltale | Climate blower stall or display init failure | Warning telltale or panel-fault indication; safe manual defaults held | Inject SPI display fault; reset or repair clears after ignition cycle |

## 7. Internal Data and Error Handling

- **Key state:** `HmiInputStateType` (debounce counters, stuck timers, accumulated encoder delta, rear-lock flag), `DisplayCacheType`, rolling TX counter, ambient dimming hysteresis state.
- **Error detection and reaction:**

| Condition | Detection | Reaction | Dem / flag |
|---|---|---|---|
| Switch bounce or stuck input | Debounce counter and 30 s hold timer (illustrative) | Discard or flag stuck input | `HmiRequest.valid = FALSE` |
| Quadrature illegal transition | Both channels change in one 5 ms scan | Ignore step, resynchronise decoder | `HmiRequest.valid = FALSE` |
| Display SPI init or refresh failure | Driver return code | Blank or safe telltale rendering, panel fault flag | `B1D49-96` (illustrative) |
| Backlight over-current or short | PWM current feedback | Disable backlight channel | Panel fault flag |
| Rear input while locked | Rear-lock flag | Reject input, show lock icon | No `HmiRequest` emitted |

## 8. Scheduling and Resource Notes

`Hmi_Scan` runs at 5 ms with WCET <= 0.5 ms (illustrative); `Display_Update` and `Backlight_Dim` run at 50 ms with WCET <= 1.5 ms (illustrative); `Status_Tx` runs at 100 ms. Static display cache and input buffers only; no heap, no recursion; encoder ISR < 20 us (illustrative). See [architecture.md](../architecture.md) Section 4.

## 9. Verification

SIL covers debounce, quadrature error handling, rear-lock gating and display cache rendering; bench tests cover switch bounce, ambient lux sweep and sleep current; HIL verifies LIN frame counter/checksum, heartbeat, telltale rendering and display-fault fallback against `SCN-BODY-CLI-001`, `SCN-BODY-CLI-003` and `SCN-BODY-CLI-004` ([Climate Control](../../../book/02-domains/body/03-functions/climate-control.md)).

## 10. Traceability

| Upstream requirement | This SWC requirement | Body scenario | Verification |
|---|---|---|---|
| `REQ-BODY-CLI-002` | `REQ-HVAC-HMI-001`, `REQ-HVAC-HMI-002`, `REQ-HVAC-HMI-003`, `REQ-HVAC-HMI-007` | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-004` | SIL / Bench / LIN conformance |
| `REQ-BODY-CLI-003` | `REQ-HVAC-HMI-002`, `REQ-HVAC-HMI-005` | `SCN-BODY-CLI-001` | HIL rear-panel |
| `REQ-BODY-CLI-004` | `REQ-HVAC-HMI-004` | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-003` | HIL telltale |
| `REQ-BODY-CLI-008` | `REQ-HVAC-HMI-006` | `SCN-BODY-CLI-005` | HIL status |
| `REQ-BODY-CLI-009` | `REQ-HVAC-HMI-004`, `REQ-HVAC-HMI-010` | `SCN-BODY-CLI-003` | HIL telltale / UDS session |
| `REQ-BODY-CLI-010` | `REQ-HVAC-HMI-003`, `REQ-HVAC-HMI-008`, `REQ-HVAC-HMI-009`, `REQ-HVAC-HMI-010` | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004` | HIL network / display fault |

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25 / 2026-12-26) | Status |
|---|---|---|
| HVAC control panels use rotary encoder or button HMI with display and backlighting and exchange requests over LIN | [IC Navigator - Automotive HVAC Control Unit](https://icnavigator.com/applications/automotive-electronics-assemblies/hvac-control-unit/); [Infineon HVAC control module](https://www.infineon.com/application/automotive-hvac-control) | Vendor claim; accessed 2026-12-25. Debounce, heartbeat and dimming values are **(illustrative)** |
| LIN 2.x / ISO 17987 frames carry checksums and error detection for body panel communication | [ISO 17987-1:2025](https://www.iso.org/standard/85125.html); [Wikipedia - Local Interconnect Network](https://en.wikipedia.org/wiki/Local_Interconnect_Network) | Standard / secondary source; accessed 2026-12-25. Counter width and 100 ms / 1 s cycles are **(illustrative)** |
| FMVSS 103 requires driver-visible defrost performance; warning telltales support visibility fault reporting | [49 CFR 571.103](https://www.law.cornell.edu/cfr/text/49/571.103) | Regulation; accessed 2026-12-25. Telltale symbol design is **(assumption)** |

## References

1. [IC Navigator - Automotive HVAC Control Unit](https://icnavigator.com/applications/automotive-electronics-assemblies/hvac-control-unit/) - accessed 2026-12-25.
2. [Infineon - HVAC control module](https://www.infineon.com/application/automotive-hvac-control) - accessed 2026-12-25.
3. [ISO 17987-1:2025](https://www.iso.org/standard/85125.html) - accessed 2026-12-25.
4. [Wikipedia - Local Interconnect Network](https://en.wikipedia.org/wiki/Local_Interconnect_Network) - accessed 2026-12-25.
5. [49 CFR 571.103 - FMVSS 103](https://www.law.cornell.edu/cfr/text/49/571.103) - accessed 2026-12-25.
6. [Climate Control function page](../../../book/02-domains/body/03-functions/climate-control.md).
7. [Requirements Trace](../requirements-trace.md) | [Level Chain](../level-chain.md).
