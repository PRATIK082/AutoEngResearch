# Diagnostic Trouble Codes (DTC) and AUTOSAR DEM/DCM

A Diagnostic Trouble Code (DTC) is the standardised identifier an ECU uses to report a monitored malfunction. In a UDS server each DTC is paired with an 8-bit status byte and may also carry severity, a functional unit, a snapshot (freeze frame) and extended data. ISO 14229-1 defines the DTC encoding, the status byte and the ReadDTCInformation (0x19) and ClearDiagnosticInformation (0x14) services; AUTOSAR Classic Platform implements the fault memory in the Diagnostic Event Manager (Dem) and exposes it through the Diagnostic Communication Manager (Dcm) ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), [AUTOSAR CP SWS Diagnostic Communication Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf)).

This page covers DTC format, the status byte, lifecycle, severity, snapshots and extended data, aging and healing, the Dem/Dcm division of labour and the boundary with OBD-II. The service and transport overview is in [UDS Services and Diagnostic Transports](uds-services.md); the platform overview is in [Diagnostics Platform](README.md).

## 1. DTC Formats and Identifiers

### 1.1 The 3-byte UDS DTC

**Normative (ISO 14229-1):** a DTC is a 24-bit value sent as three bytes: DTCHighByte, DTCMiddleByte and DTCLowByte. ISO 14229-1 does not define one universal meaning for the three bytes; the server also reports a DTCFormatIdentifier that tells the tester how to decode them ([ISO 14229-1:2020 sample](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf), [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html)).

| DTCFormatIdentifier | Name | Meaning |
|---|---|---|
| 0x00 | SAE_J2012-DA_DTCFormat_00 | 3-byte DTC following SAE J2012-DA / ISO 15031-6 decoding: the first two bytes form the 5-character P/C/B/U code and the low byte is the Failure Type Byte (FTB) |
| 0x01 | ISO_14229-1_DTCFormat | Raw 3-byte DTC whose meaning is defined by the vehicle manufacturer |
| 0x02 | SAE_J1939-73_DTCFormat | SAE J1939-73 heavy-duty format (SPN/FMI/OC) |
| 0x03 | ISO_11992-4_DTCFormat | ISO 11992-4 format |
| 0x04 | SAE_J2012-DA_DTCFormat_04 | World-Wide Harmonized OBD (ISO 27145-2) format |
| 0x05-0xFF | Reserved | ISO/SAE reserved |

Source: [ISO 14229-1:2020 sample](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf) Annex D and [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html). A server uses only one DTCFormatIdentifier.

### 1.2 SAE J2012-DA display format and the Failure Type Byte

In the widely used SAE J2012-DA format (DTCFormatIdentifier 0x00), the 2-byte base code is displayed as one letter and four hexadecimal digits, and the third byte is appended as a two-digit Failure Type Byte:

- Letter from the first two bits: 00 = P (powertrain), 01 = C (chassis), 10 = B (body), 11 = U (network/communication).
- The next digit (0-3) indicates whether the code is defined by the standard or by the vehicle manufacturer; the following three hexadecimal digits identify the subsystem and fault.
- Failure Type Byte (FTB): the failure mode of that circuit or system (for example open circuit, short to ground, signal implausible, missing message).

| Displayed DTC | 3-byte hex (illustrative) | Meaning |
|---|---|---|
| P0301-00 | 0x030100 | 2-byte base code 0x0301 = P0301, FTB 0x00 = no sub-type information |
| B1A2B-16 | 0x9A2B16 | 2-byte base code 0x9A2B = B1A2B, FTB 0x16 = circuit voltage below threshold |

Sources: [py-uds Diagnostic Trouble Code](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html), [ocsaly: Six-Digit VW Fault Codes](https://ocsaly.com/dtc-failure-type-byte/), [SAE J2012-DA](https://www.sae.org/standards/j2012da_202607-digital-annex-diagnostic-trouble-code-definitions-failure-type-byte-definitions). The exact SAE wording is copyrighted and OEM tools may word it differently; verify the FTB in the OEM diagnostic description.

**Common Failure Type Byte values (curated examples):**

| FTB | Typical meaning | FTB | Typical meaning |
|---|---|---|---|
| 0x00 | No sub-type information | 0x29 | Signal invalid |
| 0x11 | Circuit short to ground | 0x2F | Signal erratic |
| 0x12 | Circuit short to battery | 0x62 | Signal compare failure |
| 0x13 | Circuit open | 0x64 | Signal plausibility failure |
| 0x14 | Circuit short to ground or open | 0x87 | Missing message |
| 0x15 | Circuit short to battery or open | 0x88 | Bus off |
| 0x16 | Circuit voltage below threshold | 0x96 | Component internal failure |
| 0x17 | Circuit voltage above threshold | 0x1C | Circuit voltage out of range |

Sources: [AUTOXIUM DTC and status byte decoder guide](https://autoxium.com/tools/diagnostic/dtc-decoder/guide), [SAE J2012-DA](https://www.sae.org/standards/j2012da_202607-digital-annex-diagnostic-trouble-code-definitions-failure-type-byte-definitions), [ocsaly: The DTC Failure Type Byte](https://ocsaly.com/dtc-failure-type-byte/). These are examples, not an exhaustive or officially worded table.

### 1.3 2-byte OBD-II DTCs versus 3-byte UDS DTCs

OBD-II (SAE J1979 / ISO 15031-5) modes 03 and 07 return emission-related DTCs as 2-byte values (the 5-character P/C/B/U code without FTB); UDS 0x19 returns 3-byte DTCs plus a status byte. The third byte (FTB) in UDS/SAE J2012-DA gives the failure mode, which is why a workshop report shows B1A2B-16 or P0301-00 while a generic OBD-II tool shows only P0301 ([py-uds Diagnostic Trouble Code](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html), [ocsaly: Six-Digit VW Fault Codes](https://ocsaly.com/dtc-failure-type-byte/)).

**Other identifiers carried with DTCs:**

- **Functional unit:** a 1-byte, OEM-defined grouping of DTCs (for example all door/window faults). It is returned in the severity record report types 0x07/0x08 alongside severity, DTC and status ([py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html)).
- **GroupOfDTC:** 3-byte values used by ClearDiagnosticInformation (0x14): 0xFFFFFF all DTCs, 0xFFFF33 emissions, 0xFFFFD0 safety, 0xFFFFFE VOBD. Values in the 0xFFFF00-0xFFFFFE range act as functional-group identifiers rather than individual DTCs ([ISO 14229-1:2020 sample](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf), [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html)).

## 2. DTC Status Byte (ISO 14229-1 Annex D.2)

Every DTC in a 0x19 response is accompanied by an 8-bit status byte (`statusOfDTC`). The bit definitions are normative in ISO 14229-1 Annex D.2.

| Bit | Mask | Name | Meaning |
|---|---|---|---|
| 0 | 0x01 | testFailed | Result of the most recently completed diagnostic test: 1 = failed, 0 = passed |
| 1 | 0x02 | testFailedThisOperationCycle | The test failed at least once during the current operation cycle; reset at the start of a new operation cycle or by ClearDiagnosticInformation |
| 2 | 0x04 | pendingDTC | The test failed at any time during the current or last completed operation cycle; only updated when the test runs and completes; cleared after a completed operation cycle in which the test passed and never failed |
| 3 | 0x08 | confirmedDTC | A malfunction was detected often enough to warrant long-term storage in fault memory; does not mean the fault is present now; cleared by 0x14, by aging, or when the fault record is overwritten due to memory overflow |
| 4 | 0x10 | testNotCompletedSinceLastClear | 1 = no test has completed since the last ClearDiagnosticInformation; 0 = at least one test (passed or failed) completed since the last clear |
| 5 | 0x20 | testFailedSinceLastClear | The test failed at least once since the last ClearDiagnosticInformation |
| 6 | 0x40 | testNotCompletedThisOperationCycle | 1 = the test has not completed during the current operation cycle; 0 = at least one test completed in this cycle |
| 7 | 0x80 | warningIndicatorRequested | The ECU requests a warning indicator for this DTC (lamp, text, telltale); always 0 if the DTC has no indicator |

Sources: [py-uds Diagnostic Trouble Code](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html), [DBC Utility: UDS DTCs explained](https://dbcutility.com/blog/uds-dtc-0x19-status-byte/), [ISO 14229-1:2020 sample](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf) Annex D.2, [ISO 14229-1:2013 preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+14229-1-2013.pdf).

**DTCStatusAvailabilityMask:** responses such as reportDTCByStatusMask (0x02) include a DTCStatusAvailabilityMask byte that tells the tester which status bits the server supports. A bit that is 0 in the availability mask is reported as 0 in every DTC status byte, even if the tester sets it in the request mask. In AUTOSAR, the Dem module owns this mask and Dcm reads it with `Dem_GetDTCStatusAvailabilityMask` ([AUTOSAR CP SWS Dcm](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), section 7.4.2.1). Read the availability mask before interpreting status bits from an unfamiliar ECU.

**Worked status examples (illustrative):**

| Status | Bits set | Interpretation |
|---|---|---|
| 0x09 | testFailed, confirmedDTC | Stored fault that is failing right now |
| 0x08 | confirmedDTC | Confirmed fault whose most recent test passed |
| 0x2F | testFailed, testFailedThisOperationCycle, pendingDTC, confirmedDTC, testFailedSinceLastClear | Failing now, pending and confirmed |
| 0x50 | testNotCompletedSinceLastClear, testNotCompletedThisOperationCycle | Typical state just after a clear: no test has run yet |
| 0x89 | testFailed, confirmedDTC, warningIndicatorRequested | Failing and stored, with warning indicator requested |

Source for the examples: [DBC Utility: UDS DTCs explained](https://dbcutility.com/blog/uds-dtc-0x19-status-byte/). A scan tool labelled "active" usually means testFailed (bit 0); "stored" or "historic" usually means confirmedDTC (bit 3) without testFailed.

**Cycles and thresholds:** the status byte is updated at test completion and at operation-cycle boundaries. What counts as an operation cycle (ignition cycle, driving cycle, warm-up cycle), how many failed cycles confirm a DTC, and how many clean cycles age it are defined by the vehicle manufacturer or by regulation, not by the bit definitions themselves ([py-uds Diagnostic Trouble Code](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html)). In AUTOSAR Classic, this is configured per event (operation cycles, confirmation threshold, aging threshold) and processed by Dem.

## 3. DTC Severity, Class, and Functional Unit

DTCs may carry a 1-byte `DTCSeverity` value. It encodes two kinds of information:

| Bits | Field | Values |
|---|---|---|
| 7 | Severity: checkImmediately (0x80) | 1 = the failure requires an immediate check of the vehicle |
| 6 | Severity: checkAtNextHalt (0x40) | 1 = the failure requires a check at the next halt |
| 5 | Severity: maintenanceOnly (0x20) | 1 = the failure requests maintenance only |
| 4-0 | DTC class (GTR class, mandatory in ISO 14229-1:2020) | bit 0 = unclassified (0x01); bit 1 = class 1, GTR module B Class A (0x02); bit 2 = class 2, Class B1 (0x04); bit 3 = class 3, Class B2 (0x08); bit 4 = class 4, Class C (0x10) |

- The upper three bits (7-5) are the optional severity/action flags; they were the only bits defined in ISO 14229-1:2013. ISO 14229-1:2020 made the lower five bits the mandatory DTC class field ([ISO 14229-1:2020 sample](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf) Annex D.3, [py-uds Diagnostic Trouble Code](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html)).
- Severity is a classification defined by the ECU software/calibration; it does not change during vehicle operation ([py-uds Diagnostic Trouble Code](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html)).
- A server advertises supported severity bits in the DTCSeverityAvailabilityMask returned by the severity report types (0x19 0x07, 0x08, 0x09). In AUTOSAR, Dem manages the severity availability mask and Dcm reads it from Dem ([AUTOSAR CP SWS Dcm](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), section 7.4.2.1).
- **Guidance:** read the severity availability mask and the functional unit from the ECU specification before relying on severity in a body-ECU diagnostic flow. A body ECU that reports a zero severity availability mask is not violating the standard; severity support is optional for non-emissions use.

## 4. DTC Lifecycle: Debouncing, Pending, Confirmation, Healing, and Aging

### 4.1 Monitor, debounce and fault detection counter

A diagnostic monitor (typically an application SWC) tests a function periodically and reports a result. Debouncing prevents a single noisy sample from setting a DTC:

- **Fault Detection Counter (FDC):** an 8-bit signed value (-128 to +127) per DTC. A failed test increments it, a passed test decrements it by an implementation-specific step. testFailed is set when the counter reaches +127 and cleared when it reaches -128; the counter resets to 0 at the start of each operation cycle. ReadDTCInformation reportType 0x14 returns DTCs with a positive FDC (DTCs that have not yet set status bits) ([py-uds Diagnostic Trouble Code](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html), [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html)).
- **AUTOSAR Dem debouncing:** AUTOSAR Dem supports monitor-internal debouncing (the SWC reports PREPASSED/PREFAILED/FAILED/PASSED) and Dem-side counter-based or time-based debouncing. SWCs report events with `Dem_SetEventStatus`; the Dem also accepts status values such as `DEM_EVENT_STATUS_FDC_THRESHOLD_REACHED` for monitor-internal debounced events ([AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf)).
- **Operation cycle:** an OEM/regulation-defined cycle (ignition cycle, driving cycle, warm-up cycle). Status bits such as testFailedThisOperationCycle and testNotCompletedThisOperationCycle are reset or updated at cycle boundaries; AUTOSAR Dem configures the cycle per event with `DemOperationCycle` and `DemAgingCycleRef` ([AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), section 7.6).

### 4.2 Lifecycle flow

The diagram shows the main transitions of a diagnostic event from test to confirmation, healing, aging or manual clear. It is a simplification: the real bit updates follow ISO 14229-1 Annex D and the OEM's confirmation and aging configuration.

```mermaid
flowchart TD
    A(["Power-on or new operation cycle"]) --> B["Monitor runs with debounce"]
    B --> C{"Test completed?"}
    C -- "No" --> N["TNCTOC = 1<br/>TNCSLC = 1 after a clear"]
    C -- "Passed" --> P["testFailed = 0<br/>pendingDTC clears after a clean completed cycle"]
    C -- "Failed" --> F["testFailed = 1<br/>testFailedThisOperationCycle = 1<br/>testFailedSinceLastClear = 1<br/>pendingDTC = 1"]
    F --> G{"Confirmation criteria met?<br/>OEM or regulation defined"}
    G -- "No, wait for another cycle" --> H["pendingDTC = 1, confirmedDTC = 0"]
    H --> A
    G -- "Yes" --> I["confirmedDTC = 1<br/>store snapshot and extended data in NVM"]
    I --> J{"Warning indication healed<br/>and test passes?"}
    J -- "No or fault recurs" --> I
    J -- "Yes" --> K["warningIndicatorRequested = 0<br/>healing complete; pendingDTC = 0"]
    K --> L{"Aging threshold reached?<br/>no failure for configured cycles"}
    L -- "No or fault recurs" --> I
    L -- "Yes" --> M["DTC aged<br/>confirmedDTC = 0, record erased<br/>snapshot and extended data removed"]
    M --> A
    I -- "ClearDiagnosticInformation 0x14" --> X["Cleared<br/>status bits reset; snapshot and extended data deleted"]
    X --> A
    P --> A
```

Reading the diagram:

1. **No failure yet / not completed:** if the monitor has not completed, testNotCompletedThisOperationCycle (TNCTOC) stays 1, and testNotCompletedSinceLastClear (TNCSLC) stays 1 after a clear. These bits tell the tester that "no DTC" may simply mean "not tested yet".
2. **Failure and pending:** a failed test sets testFailed, testFailedThisOperationCycle, testFailedSinceLastClear and pendingDTC. pendingDTC means the fault was seen in the current or the last completed operation cycle; it is cleared after an operation cycle completes in which the test passed and never failed ([py-uds Diagnostic Trouble Code](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html)).
3. **Confirmation:** when the confirmation criteria are met (for example failures in a configured number of operation cycles), confirmedDTC is set and the event memory entry with snapshot and extended data is stored in non-volatile memory. confirmedDTC does not mean the fault is still present; testFailed shows the latest test result. AUTOSAR AP Diagnostics describes the same idea as a trip counter that increments at the end of any operation cycle with testFailedThisOperationCycle set, where a confirmation threshold of 1 confirms the DTC in the same cycle as the failure ([AUTOSAR AP R23-11 Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf)).
4. **Healing:** in AUTOSAR Dem terminology, healing is the deactivation of the warning indicator: after a configured number of tested and passed operation cycles, warningIndicatorRequested is cleared. In general usage the term "healing" is also used loosely for the whole self-healing path (pending clearing, indicator off, aging); this page uses "healing" in the AUTOSAR sense and "aging" for removal from event memory.
5. **Aging:** when the aging counter reaches the configured threshold of failure-free cycles, confirmedDTC is cleared to 0 and the event memory entry is deleted, including snapshot and extended data. A later reoccurrence is handled like a new event ([AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), sections 7.7.8 and 7.7.9).
6. **Manual clear:** ClearDiagnosticInformation (0x14) resets the status bits and deletes snapshot and extended data immediately for the selected DTC group (subject to session and conditions).

### 4.3 Confirmation, pending and permanent DTCs

- **Pending:** a DTC that failed in the current or last completed operation cycle but is not yet confirmed. In OBD-II this is mode 07; in UDS it is status bit 2.
- **Confirmed:** a DTC stored in long-term memory (status bit 3; OBD-II mode 03 "stored" DTCs).
- **Permanent:** ISO 14229-1:2026 defines a permanent DTC as a DTC that remains in non-volatile memory even after a clear DTC request until other criteria (typically regulatory) are met, for example until the relevant monitors have successfully passed. UDS reads permanent DTCs with 0x19 reportType 0x15 reportDTCWithPermanentStatus; OBD-II reads them with mode 0A, and clearing via mode 04 or 0x14 does not remove them prematurely ([ISO 14229-1:2026 sample](https://cdn.standards.iteh.ai/samples/iso/iso-14229-1-2026/f26aaa610b774d89895bf0bb00da8250/iso-14229-1-2026.pdf), [Wikipedia: OBD-II PIDs](https://en.wikipedia.org/wiki/OBD-II_PIDs), [obd2pid: OBD standards](https://obd2pid.com/standards)). Permanent DTC handling is primarily an emissions-regulation feature; confirm whether a given body ECU implements reportType 0x15.
- **Fault memory overflow:** event memory has a finite number of entries. When it is full, new events may displace older entries according to OEM retention/priority rules; ISO 14229-1 notes that confirmedDTC can be reset when the fault record is overwritten due to memory overflow requirements, and AUTOSAR Dem exposes `DemResetConfirmedBitOnOverflow` to control this behaviour ([ISO 14229-1:2013 preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+14229-1-2013.pdf), [AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf)).

### 4.4 Aging and healing details in AUTOSAR Dem

The following are **normative AUTOSAR Classic requirements** from the Dem specification (R25-11):

- Aging removes an event from event memory when its fault conditions have not been fulfilled for a configured period of operation cycles ("aging" or "unlearning"); `DemAgingCycleCounterThreshold` defines the number of completed aging cycles after which the event memory entry is deleted.
- `DemAgingCycleRef` selects the operation/aging cycle whose status change triggers aging. `DemAgingRequiresTestedCycle` and `DemAgingRequiresNotFailedCycle` make aging count only tested or only non-failed cycles.
- The process of counting the aging counter starts when healing is completed (warningIndicatorRequested = 0).
- On reaching the threshold, the UDS status bit confirmedDTC is set to 0; the Dem also removes the event-related snapshot data (freeze frame) and extended data records. Depending on configuration (`DemStatusBitHandlingTestFailedSinceLastClear`), testFailedSinceLastClear can also be aged.
- Healing of an indicator requires all configured `DemIndicatorHealingCycleCounterThreshold` tested-and-passed operation cycles; if no indicator is configured, there is no indicator healing to wait for. If any configured indicator is still on, aging does not start.
- A reoccurrence of an unlearned (aged) event is handled like a new event.

Sources: [AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), sections 7.7.8 (Aging of diagnostic events, including SWS_Dem_00698, SWS_Dem_00493, SWS_Dem_00498, SWS_Dem_01075, SWS_Dem_00161) and 7.7.9 (Healing of diagnostic events). The same concepts exist on the Adaptive Platform, where a stored DTC ages when the configured number of passed operation cycles is reached and is then cleared from event memory ([AUTOSAR AP R23-11 Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf)).

**Aging thresholds are not fixed by the standard.** Thresholds, confirmation criteria and operation-cycle definitions are OEM or regulation specific. The value of 40 operation cycles is widely cited as an *example* (for example ISO 14229-1:2013 Annex D uses "e.g., 40 warm-up cycles" and py-uds notes "usually after 40 operation cycles"), not a default that any ECU must use ([py-uds Diagnostic Trouble Code](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html), [ISO 14229-1:2013 preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+14229-1-2013.pdf)). Always configure and test with the OEM's actual value.

### 4.5 Clear versus aging

| Aspect | ClearDiagnosticInformation (0x14) | Aging (self-healing) |
|---|---|---|
| Trigger | Tester request, allowed session/conditions | Configured number of operation cycles without a failure |
| Effect on status bits | Resets status bits; typical result 0x50 (TNCSLC and TNCTOC set) | confirmedDTC cleared to 0; other bits depend on configuration |
| Snapshot and extended data | Deleted | Deleted with the aged entry |
| Pending / indicator | Cleared with the fault memory | pendingDTC clears earlier; warning indicator heals before aging starts |
| OBD-II side effects | Resets readiness monitors, clears freeze frame and stored/pending DTCs, but not permanent DTCs | Monitors must pass; MIL can turn off after healing cycles |

Sources: [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html), [DBC Utility: UDS DTCs explained](https://dbcutility.com/blog/uds-dtc-0x19-status-byte/), [AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), [SAE J1979-2 preview](https://avadocuments2026.com/preview/sae-j1979-2-202604.pdf).

## 5. Freeze Frames, Extended Data, and Event Memory

ISO 14229-1 calls event-related data **DTCSnapshotRecord** (commonly called freeze frame or snapshot) and **DTCExtDataRecord** (extended data). Both are stored with the DTC in fault memory and read through ReadDTCInformation (0x19).

| Record type | What it is | Typical content (illustrative; OEM-defined) | Read via (0x19 reportType) |
|---|---|---|---|
| Snapshot / freeze frame | A set of data values (DIDs/PIDs) captured when the fault is detected or confirmed | Supply voltage, ambient or component temperature, vehicle speed, motor current, actuator position, odometer, timestamp | 0x03 snapshot identification, 0x04 snapshot record by DTC number, 0x05 stored data by record number |
| Extended data | Additional event-specific records, not necessarily a time series | Occurrence counter, aging counter, fault detection counter, failed-cycle counter, first/last occurrence time or mileage | 0x06 extended data by DTC number, 0x16 extended data by record number, 0x1A supported extended data records (2020) |

Sources: [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html), [ISO 14229-1:2020 sample](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf), [AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf).

**Normative details from ISO 14229-1:**

- Snapshot record numbers: 0x00 is reserved for legislated purposes; 0x01-0xFE select a specific snapshot record; 0xFF requests all snapshot records ([py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html)). In OBDonUDS (SAE J1979-2), 0x19 0x04 with snapshot record 0x00 reads the first occurrence and 0xF0 the latest occurrence ([SAE J1979-2 preview](https://avadocuments2026.com/preview/sae-j1979-2-202604.pdf)).
- A server with no matching DTC returns no DTC records after the availability mask(s). ConfirmedDTC does not guarantee that snapshot or extended data exists ([AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), note in section 7.7.7).

**AUTOSAR Dem implementation of event-related data:**

- **Event-related data** are additional data stored when an event occurs; ISO 14229-1 defines two types: snapshot data (freeze frames) and extended data. The number and sets of stored records are strongly OEM and failure specific and configurable; the SWC or another BSW module provides the data ([AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), section 7.7.7).
- **Freeze frame configuration:** non-emission-related freeze frames can be event-specific, with records addressed by relative record numbers; emission-related freeze frames are configured globally for the ECU because OBD legislation requires a single freeze frame class, and the record is addressed with 0x00. Dem supports storing one or several DIDs per freeze frame record (`DemFreezeFrameClass`) and pre-storage of freeze frames before an event is confirmed via `Dem_PrestoreFreezeFrame` / `Dem_ClearPrestoredFreezeFrame`.
- **Extended data records:** addressable by record numbers; captured on the configured trigger (`DemExtendedDataRecordTrigger`), for example when the FDC threshold is reached, at most once per operation cycle. Extended data are collected when the memory entry is created, and their update mechanism is configurable; unlike snapshots they do not necessarily represent different points in time ([AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), section 7.7.7.3).
- **Data validity and consistency:** Dem is not responsible for the validity of event-related data, and time consistency depends on the data source and storage time. When Dcm reads extended data or snapshot records it locks event-memory updates during the read (`Dem_DisableDTCRecordUpdate` / `Dem_EnableDTCRecordUpdate`) so that the tester gets a consistent record ([AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), [AUTOSAR CP SWS Dcm](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), section 7.4.2.1).
- **Storage:** event memory entries, status bits, aging counters and event-related data must survive power-off, so Dem stores them through NvM. The configuration must handle limited NvM space, event displacement, overflow and repeated writes; the NvM write strategy is an integration decision, not something the UDS standard defines.

**Why freeze frames matter for body ECUs (example, illustrative):** a window motor stall DTC is much easier to diagnose when the snapshot records supply voltage, motor current, window position, ambient temperature, odometer and timestamp. Low supply voltage (0x16/0x17) versus mechanical binding versus a missing Hall transition then becomes distinguishable without reproducing the fault. Avoid promising specific snapshot DIDs in this handbook until the ECU diagnostic specification is available.

## 6. AUTOSAR Classic DEM and DCM

### 6.1 Architecture

```mermaid
flowchart LR
    TESTER["Diagnostic tester"] -->|"CAN ISO-TP / DoIP"| PDUR["PduR"]
    PDUR --> DCM["Dcm<br/>DSL session timing security<br/>DSD dispatch and access checks<br/>DSP service processing"]
    DCM -->|"0x19, 0x14, 0x85 fault memory"| DEM["Dem<br/>event processing, debounce<br/>event memory, snapshot, extended data"]
    DCM -->|"0x22, 0x2E, 0x2F, 0x31, 0x34-0x37"| APP["RTE, SWCs, NvM, bootloader"]
    SWC["Application SW-C monitors"] -->|"Dem_SetEventStatus"| DEM
    DEM --> NVM["NvM event memory"]
    DEM --> FIM["FiM function inhibition"]
    DEM -->|"DTC status and records"| DCM
    DCM -->|"communication mode and diagnostic active"| COMB["ComM and BswM"]
    DEM --> IND["Warning indicator output"]
```

Sources for the module split and interfaces: [AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), [AUTOSAR CP SWS Diagnostic Communication Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [Vector: Diagnostics with AUTOSAR and ODX](https://cdn.vector.com/cms/content/know-how/_technical-articles/diagnostics/Diagnostics_Autosar_ODX_Part1_HanserAutomotive_201110_PressArticle_EN.pdf), [KopherBit: AUTOSAR DEM / DCM / FiM](https://kopherbit.com/en/knowledge/autosar-dem-dcm-fim-diagnostics/).

### 6.2 Dcm (Diagnostic Communication Manager)

Dcm is the UDS endpoint. It is modelled with three submodules:

- **DSL (Diagnostic Session Layer):** forwards requests from PduR to DSD, handles response timing (including P2/P2* and NRC 0x78), concurrent TesterPresent, segmented responses, periodic transmission, ResponseOnEvent, session state, security level, authentication state per diagnostic connection and communication-mode handling (full/silent/no communication) with ComM. It also blocks a diagnostic connection while a request is being processed (except concurrent TesterPresent) ([AUTOSAR CP SWS Dcm](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), sections 7.2.1-7.2.4).
- **DSD (Diagnostic Service Dispatcher):** verifies whether the service and subfunction are allowed in the active session (NRC 0x7F serviceNotSupportedInActiveSession or 0x7E subFunctionNotSupportedInActiveSession), whether the required security level is unlocked (NRC 0x33 securityAccessDenied), and whether mode dependencies are satisfied; then it forwards the request to the data processor ([AUTOSAR CP SWS Dcm](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), sections 7.3.4.3.2-7.3.4.3.4).
- **DSP (Diagnostic Service Processing):** implements the actual service behaviour. SecurityAccess is executed through application callouts: the DSP asks the application for a seed (`GetSeed`), later asks it to compare the key (`CompareKey`) and sets the security level on success. Other services are processed in Dcm, delegated to Dem (fault memory), NvM, BswM/EcuM (reset), or application SWCs via RTE/ports (DIDs, I/O control, routines) ([AUTOSAR CP SWS Dcm](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), section 9.3.2.3; [KopherBit: AUTOSAR DEM / DCM / FiM](https://kopherbit.com/en/knowledge/autosar-dem-dcm-fim-diagnostics/)).

**Dcm and Dem interaction (normative AUTOSAR):**

- Fault-memory services are by default processed directly within Dcm, which uses Dem to clear, query and read DTCs, status and related data; calling out to the application for 0x19 is an exceptional use case.
- The DTC status availability mask and the DTC severity availability mask are managed by Dem; Dcm reads them with `Dem_GetDTCStatusAvailabilityMask`.
- For ReadDTCInformation (0x19), Dcm sets DTC filters and selects snapshot/extended records through Dem APIs (`Dem_SetDTCFilter`, `Dem_SetFreezeFrameRecordFilter`, `Dem_SelectFreezeFrameData`, `Dem_SelectExtendedDataRecord`) and disables event-record updates during the read to keep the data consistent.
- Dcm configures which service and subfunction is allowed in which session and at which security level (`DcmDsdSidTabSessionLevelRef`, `DcmDsdSidTabSecurityLevelRef`, sub-service variants and mode rules). This is where a body ECU's "extended session + security level 1 for coding, programming session for 0x34-0x37" policy is enforced.

Sources: [AUTOSAR CP SWS Dcm](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), sections 7.2, 7.3.4.3 and 7.4.2.1.

### 6.3 Dem (Diagnostic Event Manager)

Dem owns the diagnostic event model and fault memory. Its main responsibilities:

- **Event processing and debouncing:** application SWCs or BSW modules report passed/failed results with `Dem_SetEventStatus`; Dem debounces (counter/time based) or accepts monitor-internal debounced results, updates the FDC and derives the UDS status bits.
- **Operation cycles:** Dem tracks configured operation cycles per event and uses cycle completion to clear testFailedThisOperationCycle, clear pendingDTC after a clean cycle, advance confirmation criteria and count healing/aging cycles.
- **Event memory:** Dem allocates event memory entries for confirmed events, applies retention/priority/overflow rules, and stores status, counters and event-related data through NvM. It manages freezing of event data while Dcm reads it.
- **Event-related data:** freeze frames and extended data records, as described in section 5, including pre-storage APIs and capture triggers.
- **Indicators and warningIndicatorRequested:** indicators (lamps, text, icons) are configured per event; the WIR status bit is the OR of the configured indicators, and indicator failure/healing cycle counters determine when the indicator turns on or off ([AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), section 7.7.9).
- **Aging and healing:** as described in section 4.4; removes aged entries and resets confirmedDTC.
- **FiM interface:** the Function Inhibition Manager (FiM) consumes Dem event status to inhibit functions that depend on a failed event. Vector describes the AUTOSAR diagnostic software as comprising DCM, DEM and FIM ([Vector: Diagnostics with AUTOSAR and ODX](https://cdn.vector.com/cms/content/know-how/_technical-articles/diagnostics/Diagnostics_Autosar_ODX_Part1_HanserAutomotive_201110_PressArticle_EN.pdf)).

**Event-to-tester flow (typical):**

1. A monitor in an application SWC detects a failure, debounces it and reports it to Dem (for example `DEM_EVENT_STATUS_FAILED`).
2. Dem updates the FDC and status bits; when the confirmation criteria are met it allocates an event memory entry, captures snapshot/extended data on the configured trigger and schedules NvM storage.
3. If an indicator is configured and its failure cycle counter threshold is reached, warningIndicatorRequested is set.
4. A tester sends `19 02 08` (read confirmed DTCs) to Dcm; Dcm asks Dem for matching DTCs and records, locks record updates during the read, and returns DTC + status + snapshot/availability data.
5. A clean repair is followed by successful monitor runs: pendingDTC clears after a clean completed cycle, the indicator heals after its healing cycles, and the entry ages out after the aging threshold.
6. Alternatively, the tester clears the group with `14 FF FF FF` (or another groupOfDTC) in an allowed session; Dem clears the status, snapshot and extended data immediately.

### 6.4 Adaptive AUTOSAR diagnostics

On the Adaptive Platform (HPCs and domain controllers), diagnostics is a functional cluster called Diagnostic Management (DM). The early Adaptive specification describes DM as a UDS diagnostic implementation according to ISO 14229-1; it owns DTC handling (3-byte DTC, UDS status byte, snapshot records, trip counter, confirmation and aging), and DTC types for OBD/J1939 are not supported ([AUTOSAR AP R17-10: Specification of Diagnostics for Adaptive Platform](https://www.autosar.org/fileadmin/standards/R17-10_R1.2.0/AP/AUTOSAR_SWS_AdaptiveDiagnostics.pdf)). Newer releases add Service-Oriented Vehicle Diagnostics (SOVD): the Diagnostic Manager also acts as an SOVD server and routes to subcomponents, reusing the same port instances as the corresponding UDS services for equivalent use cases ([AUTOSAR AP R24-11: Explanation of Service-Oriented Vehicle Diagnostics](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf), [AUTOSAR AP R23-11: Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf)). **Assumption:** most current body ECUs use Classic AUTOSAR or a bare-metal/RTOS stack, not Adaptive AUTOSAR; Adaptive diagnostics matters at the HPC/domain-controller end of the vehicle.

## 7. OBD-II Relevance and the UDS Boundary

### 7.1 OBD-II and EOBD services

OBD-II (US) and EOBD (Europe) are legislated emissions diagnostic requirements. The tester-facing services are SAE J1979 / ISO 15031-5 services ("modes") $01-$0A on board diagnostics. They are distinct from the manufacturer-enhanced UDS services used for body ECUs ([ISO 15031-5:2015](https://www.iso.org/standard/66368.html), [SAE J1979](https://saemobilus.sae.org/standards/j1979_199709-e-e-diagnostic-test-modes), [ETAS: OBDonCAN](https://docs.etas.com/inca/docs/V7.6/EN/Subsystems/ODX/Content/Topics/OBDonCAN.htm)).

| Service | Name | Relevance to DTCs and fault memory |
|---|---|---|
| $01 | Request current powertrain diagnostic data (PIDs) | PID 01 reports MIL status, number of stored DTCs and readiness monitor status |
| $02 | Request powertrain freeze frame data | Snapshot of emission-related PIDs captured with the DTC that stored the freeze frame |
| $03 | Request emission-related stored DTCs | Confirmed emission-related DTCs as 2-byte P/C/B/U codes |
| $04 | Clear/reset emission-related diagnostic information | Clears stored DTCs, freeze frame and readiness monitors; does not clear permanent DTCs |
| $05 | Oxygen sensor monitoring test results | Non-CAN protocols; on CAN the information is in $06 |
| $06 | On-board monitoring test results | Test results for monitored systems |
| $07 | Request emission-related DTCs detected in current or last completed driving cycle | Pending DTCs (2-byte codes) |
| $08 | Request control of on-board system, test or component | Bidirectional control; support varies widely |
| $09 | Request vehicle information | VIN, calibration ID, calibration verification number, in-use performance tracking |
| $0A | Request emission-related DTCs with permanent status | Permanent DTCs that survive mode $04 clearing until monitors pass |

Sources: [SAE J1979 standard page](https://saemobilus.sae.org/standards/j1979_199709-e-e-diagnostic-test-modes), [ETAS: OBDonCAN](https://docs.etas.com/inca/docs/V7.6/EN/Subsystems/ODX/Content/Topics/OBDonCAN.htm), [Wikipedia: OBD-II PIDs](https://en.wikipedia.org/wiki/OBD-II_PIDs), [obd2pid: OBD standards](https://obd2pid.com/standards), [x-engineer: OBD modes](https://x-engineer.org/on-board-diagnostics-obd-modes-operation-diagnostic-services/).

### 7.2 What this means for body ECUs

- OBD-II/EOBD is emissions-focused: emissions-related powertrain ECUs answer the generic OBD services through the OBD connector or gateway. Body ECUs (BCM, door, seat, lighting, zone controllers) are not emissions ECUs and are diagnosed with manufacturer-enhanced UDS services (0x22, 0x2E, 0x2F, 0x31, 0x19, 0x14 and others) using an OEM tester and ODX description. Do not assume that a generic OBD-II scan tool can read body-module DTCs.
- Body DTCs still commonly follow the SAE J2012-DA 3-byte format (for example a B-code base plus FTB) so that the same DTC definitions and service tools can be reused, but they are returned through UDS 0x19 with a status byte, not through OBD mode 03 ([py-uds Diagnostic Trouble Code](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html), [SAE J2012-DA](https://www.sae.org/standards/j2012da_202607-digital-annex-diagnostic-trouble-code-definitions-failure-type-byte-definitions)).
- OBD-specific concepts still shape the UDS data model: freeze frames, pending/confirmed/permanent DTCs, warning indicators, severity/class (GTR classes) and readiness-style test completion bits. ISO 14229-1 Annex D notes that DTC confirmation and aging thresholds can be mandated by OBD regulations as well as by the OEM.

### 7.3 OBDonUDS (SAE J1979-2) and WWH-OBD

Newer emissions regulations move OBD onto ISO 14229-1 UDS: SAE J1979-2 (OBDonUDS) maps the SAE J1979 services to UDS services and DIDs, and WWH-OBD (ISO 27145) uses ISO 14229-1 DTC reporting with DTCFormatIdentifier 0x04 ([SAE J1979-2 preview](https://avadocuments2026.com/preview/sae-j1979-2-202604.pdf), [ISO 14229-1:2020 sample](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf)).

| OBD service (SAE J1979) | OBDonUDS mapping (SAE J1979-2, selection) |
|---|---|
| $01 ReadDataStream | 0x22 DID 0xF400-0xF5FF and 0xF700-0xF7FF |
| $02 ReadFreezeFrame | 0x19 0x04 snapshot record 0x00 (first occurrence) or 0xF0 (latest occurrence) |
| $03 ReadConfirmedDTCs | 0x19 0x42 0x33 0x08 0x02 (2-byte DTC + Failure Type Byte + status byte) |
| $04 ClearDTCs | 0x14 0xFFFF33 |
| $06 ReadDiagnosticTestResults | 0x19 0x06 DTC 0x92 |
| $07 ReadPendingDTCs | 0x19 0x42 0x33 0x04 0x02 |

Source: [SAE J1979-2 preview, Tables 3 and 4](https://avadocuments2026.com/preview/sae-j1979-2-202604.pdf). The table is a selection; remaining services are mapped to equivalent DIDs, routines or DTC reports in the standard. This does not change body-ECU diagnostics: body modules remain outside the emissions OBD service set unless a specific regulation or OEM includes them.

## 8. How Body ECUs Use DTCs and DEM

**Monitors to DTCs.** A body ECU's application SWCs run monitors and report events to Dem (or set their own status bits in a bare-metal stack):

| Body function | Example monitor | Typical DTC / FTB (illustrative) | Snapshot / extended data worth capturing | Possible degradation via FiM |
|---|---|---|---|---|
| Lamp output | Output current or voltage sense, open-load detection | 0x13 open circuit, 0x11 short to ground, 0x12 short to battery | Supply voltage, output current, lamp state, temperature, odometer | Lamp-out warning; bulb test via 0x2F; no safety degradation for interior lamps |
| Window or sunroof motor | Hall transitions, motor current, movement timeout | 0x65 too few transitions, 0x96 component internal failure, 0x16/0x17 supply voltage | Supply voltage, motor current, position, direction, temperature, timestamp | Disable one-touch auto-close/remote close while anti-pinch sensing is unreliable; keep manual control |
| Door lock / door ajar | Feedback switch, movement timeout | 0x64 plausibility failure, 0x07 mechanical failure | Supply voltage, lock feedback states, door switch states, timestamp | Warning message; lock/unlock test via 0x2F; check child-lock implications |
| LIN slave (switch, sensor, motor) | Missing periodic frame, checksum/error counter | 0x87 missing message, or a network U-code stored in the LIN master | Supply voltage, LIN error counters, slave NAD, last received frame, timestamp | Substitute default/assumed value where safe, show warning or disable dependent comfort function |
| Switch or sensor input | Stuck or implausible signal, range check | 0x23 stuck low, 0x24 stuck high, 0x2F signal erratic, 0x64 plausibility failure | Raw and debounced value, supply voltage, related switch states | Ignore the faulty input and use a safe fallback |
| Supply voltage | Voltage monitor | 0x16 voltage below threshold, 0x17 voltage above threshold | Battery voltage, temperature, operation attempted | Block coding, routines, actuator tests and flashing until voltage recovers |

The FTB examples follow SAE J2012-DA conventions ([AUTOXIUM DTC decoder guide](https://autoxium.com/tools/diagnostic/dtc-decoder/guide), [SAE J2012-DA](https://www.sae.org/standards/j2012da_202607-digital-annex-diagnostic-trouble-code-definitions-failure-type-byte-definitions)); the monitor algorithms, DTC numbers, thresholds and snapshot DIDs are OEM-specific and must come from the ECU diagnostic specification. Field-practice examples confirm the pattern: body controllers store lamp open/short faults and no-communication faults for LIN slaves, and a shorted LIN wire produces a no-communication fault for every slave on that branch ([VW J519 Body Control Module faults](https://ocsaly.com/vw-j519-body-control-module)).

**Indicators in body ECUs.** Warning indicators are not limited to the engine MIL: Dem indicators can be lamps, text messages or icons, and the WIR bit is the OR of all configured indicators for an event ([AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), section 7.7.9). Body examples include a bulb-out telltale or message, a door/lock warning in the cluster or display, and a "window not normalised" reminder. Whether an event drives a visible indicator, only a stored DTC, or both is a configuration decision.

**Power modes, NVM and operation cycles.** Body ECUs may run many short operation cycles (ignition on/off without driving). The OEM must define which cycle counts for pending, confirmation, healing and aging so that a fault does not age out prematurely while the vehicle is parked, or stay stored forever because the ECU never completes a full cycle. Event memory, status bits, aging counters and snapshot data live in non-volatile memory; low-voltage or interrupted writes must not corrupt the fault memory (NvM CRC and write strategy). A tester can clear DTCs via 0x14 only in the allowed session/conditions, and after a clear all tests report testNotCompletedSinceLastClear/testNotCompletedThisOperationCycle until they run again.

**LIN masters and class III slaves.** For signal-based LIN slaves (classes I/II), the LIN master (often the BCM) stores the DTC in its own Dem; the slave does not need a fault memory. For class III slaves with an independent UDS stack, the slave stores its own DTCs and the external tester reaches them through the master using the slave's NAD ([ISO 14229-7:2022 sample](https://cdn.standards.iteh.ai/samples/81381/2ff0bb813f9747e5a9ad1c4847b50615/ISO-14229-7-2022.pdf)). This affects where freeze frames are stored and which ECU must be cleared after a repair.

**Typical body-ECU DTC configuration choices (engineering guidance; confirm per ECU):** which status bits are supported (availability mask), how many failed cycles confirm a DTC, how many clean cycles heal the indicator and age the entry, which DIDs are captured in snapshots, which extended counters are stored, which indicators are mapped, and which functions FiM inhibits. A DTC that is confirmed after one cycle with an immediate indicator is reasonable for a lamp open circuit; a motor stall may need debouncing, snapshot data and function inhibition to avoid repeating a damaging movement. These examples are illustrative, not prescriptive.

## 9. Safety and Security Considerations

**Safety:**

- DTCs and warning indicators inform the driver and the workshop. Clearing DTCs (0x14) or disabling DTC updates (0x85) can hide a real fault; restrict both to the sessions and conditions intended by the OEM, and restore 0x85 01 after programming (engineering guidance).
- Event memory is finite. Retention and overflow rules must not silently drop safety-relevant DTCs (for example anti-pinch sensor faults or lamp failures) in favour of low-priority comfort faults; define priority and retention with the OEM. Integrity of snapshot/extended data matters because diagnostic decisions and field analyses rely on it.
- In body ECUs, some faults lead to function inhibition or degradation via FiM (for example disabling one-touch auto-close or remote window close when anti-pinch sensing is unreliable). The degraded state must remain safe: manual control and obstruction protection must still work. If a body function carries an ASIL (for example window anti-pinch), the fault reaction and diagnostic coverage are part of the ISO 26262 safety concept, not just a DTC configuration.
- Reading snapshot and extended data before clearing preserves evidence for low-voltage, intermittent or mechanical faults; some ECUs refuse 0x14 with NRC 0x22 conditionsNotCorrect until preconditions are met.

**Security:**

- Fault memory and freeze frames reveal vehicle identity, usage, mileage and timestamps. Fault memory is also service evidence: unauthorised clearing can hide tampering, and unauthorised coding or actuator tests can create or mask faults. Access to 0x14, 0x2E, 0x2F, 0x31, 0x85 and 0x34-0x37 must therefore be controlled by session, security level and authenticated tester identity.
- SecurityAccess (0x27) is weak by itself (see [UDS Services and Diagnostic Transports](uds-services.md), section 5). ISO 14229-1:2020 introduced Authentication (0x29); TLS on DoIP, gateway firewalling and secure boot/flashing close the remaining gaps.
- ISO/SAE 21434:2021 requires cybersecurity risk management across the lifecycle, including threat analysis and risk assessment (clause 15) and concept/product-development activities (clauses 9 and 10); UNECE R155 requires a Cyber Security Management System for vehicle type approval ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155](https://unece.org/sites/default/files/2021-03/R155e.pdf)).
- AUTOSAR AP Intrusion Detection System Manager supports diagnostic access to persisted security events, where each security event references a diagnostic event and DTC; this is one way to make diagnostic abuse visible to a vehicle security operations centre ([AUTOSAR AP R24-11: Specification of Intrusion Detection System Manager](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_IntrusionDetectionSystemManager.pdf), section 7.11).

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| DTCs in UDS are 3 bytes and DTCFormatIdentifier selects the decoding (SAE J2012-DA, ISO 14229-1, J1939-73, ISO 11992-4, ISO 27145-2) | [ISO 14229-1:2020 sample](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf), [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html) | accessed 2026-12-25 |
| DTC status byte bits 0-7: testFailed, testFailedThisOperationCycle, pendingDTC, confirmedDTC, testNotCompletedSinceLastClear, testFailedSinceLastClear, testNotCompletedThisOperationCycle, warningIndicatorRequested | [py-uds Diagnostic Trouble Code](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html), [DBC Utility: UDS DTCs explained](https://dbcutility.com/blog/uds-dtc-0x19-status-byte/), [ISO 14229-1:2020 sample](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf) | accessed 2026-12-25 |
| FDC ranges from -128 to +127, testFailed sets at +127, reportType 0x14 returns positive FDCs; pendingDTC clears after a clean cycle | [py-uds Diagnostic Trouble Code](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html), [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html), [UDS Data Parameter (Ducal Blog)](https://lexma1412.github.io/2024/05/31/UDS_DataParameter.html) | accessed 2026-12-25 |
| Aging counter thresholds (for example 40 cycles) are OEM/regulation-specific examples, not fixed defaults; aging removes confirmedDTC and event-related data | [py-uds Diagnostic Trouble Code](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html), [ISO 14229-1:2013 preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+14229-1-2013.pdf), [AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) | accessed 2026-12-25 |
| AUTOSAR Dem aging counting starts when healing is completed (WIR = 0), deletes snapshot/extended data on aging, and supports DemAgingCycleCounterThreshold / DemAgingCycleRef / DemAgingRequiresTestedCycle / DemAgingRequiresNotFailedCycle | [AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) | accessed 2026-12-25; normative AUTOSAR R25-11 |
| Freeze frames are configured event-specifically for non-emissions use, while emission-related freeze frames use one global class addressed with record 0x00; extended data are captured on configured triggers | [AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), [ISO 14229-1:2020 sample](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf) | accessed 2026-12-25 |
| Dcm uses Dem for fault-memory services, gets status and severity availability masks from Dem, and locks record updates while reading snapshots/extended data | [AUTOSAR CP SWS Diagnostic Communication Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) | accessed 2026-12-25 |
| AUTOSAR diagnostic software in Classic Platform comprises Dcm, Dem and FiM; Dem handles events and FiM inhibits functions | [Vector: Diagnostics with AUTOSAR and ODX (Part 1)](https://cdn.vector.com/cms/content/know-how/_technical-articles/diagnostics/Diagnostics_Autosar_ODX_Part1_HanserAutomotive_201110_PressArticle_EN.pdf), [KopherBit: AUTOSAR DEM / DCM / FiM](https://kopherbit.com/en/knowledge/autosar-dem-dcm-fim-diagnostics/) | accessed 2026-12-25 |
| Adaptive AUTOSAR Diagnostic Management implements ISO 14229-1 diagnostics and newer releases act as an SOVD server | [AUTOSAR AP R17-10 Specification of Diagnostics for Adaptive Platform](https://www.autosar.org/fileadmin/standards/R17-10_R1.2.0/AP/AUTOSAR_SWS_AdaptiveDiagnostics.pdf), [AUTOSAR AP R24-11 EXP SOVD](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf), [AUTOSAR AP R23-11 Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) | accessed 2026-12-25 |
| OBD-II uses SAE J1979 / ISO 15031-5 services $01-$0A with 2-byte DTCs, mode 03/07/0A and mode 04 clearing; OBDonUDS (SAE J1979-2) maps these services onto UDS 0x22/0x19/0x14 | [SAE J1979](https://saemobilus.sae.org/standards/j1979_199709-e-e-diagnostic-test-modes), [ISO 15031-5:2015](https://www.iso.org/standard/66368.html), [SAE J1979-2 preview](https://avadocuments2026.com/preview/sae-j1979-2-202604.pdf), [ETAS: OBDonCAN](https://docs.etas.com/inca/docs/V7.6/EN/Subsystems/ODX/Content/Topics/OBDonCAN.htm) | accessed 2026-12-25 |
| ClearDiagnosticInformation resets status bits and deletes snapshot and extended data; 0x19 severity records include DTCSeverity, functional unit, DTC and status | [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html), [DBC Utility: UDS DTCs explained](https://dbcutility.com/blog/uds-dtc-0x19-status-byte/) | accessed 2026-12-25 |
| Body controllers store lamp and LIN communication faults; diagnostic actuator tests are used on body outputs | [VW J519 Body Control Module faults](https://ocsaly.com/vw-j519-body-control-module), [Snap-on: Body Electrical Operation and Testing](https://snapon.com/EN/UK/Diagnostics/News-Centre/technical-focus/body-electrical-operation-and-testing) | accessed 2026-12-25; field-practice sources |

## References

1. [ISO 14229-1:2026 - Road vehicles - Unified diagnostic services (UDS) - Part 1: Application layer](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
2. [ISO 14229-1:2026 sample PDF](https://cdn.standards.iteh.ai/samples/iso/iso-14229-1-2026/f26aaa610b774d89895bf0bb00da8250/iso-14229-1-2026.pdf) - accessed 2026-12-25.
3. [ISO 14229-1:2020 sample PDF](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf) - accessed 2026-12-25.
4. [ISO 14229-1:2013 preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+14229-1-2013.pdf) - accessed 2026-12-25.
5. [ISO 15031-5:2015 - Emissions-related diagnostic services](https://www.iso.org/standard/66368.html) - accessed 2026-12-25.
6. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
7. [UNECE Regulation No. 155 - Cyber security and cyber security management system](https://unece.org/sites/default/files/2021-03/R155e.pdf) - accessed 2026-12-25.
8. [AUTOSAR CP R25-11 - Specification of Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25.
9. [AUTOSAR CP R25-11 - Specification of Diagnostic Communication Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) - accessed 2026-12-25.
10. [AUTOSAR AP R17-10 - Specification of Diagnostics for Adaptive Platform](https://www.autosar.org/fileadmin/standards/R17-10_R1.2.0/AP/AUTOSAR_SWS_AdaptiveDiagnostics.pdf) - accessed 2026-12-25.
11. [AUTOSAR AP R23-11 - Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) - accessed 2026-12-25.
12. [AUTOSAR AP R24-11 - Explanation of Service-Oriented Vehicle Diagnostics](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) - accessed 2026-12-25.
13. [AUTOSAR AP R24-11 - Specification of Intrusion Detection System Manager](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_IntrusionDetectionSystemManager.pdf) - accessed 2026-12-25.
14. [py-uds documentation - Diagnostic Trouble Code (DTC)](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html) - accessed 2026-12-25.
15. [py-uds documentation - Diagnostic services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html) - accessed 2026-12-25.
16. [Vector - Diagnostics with AUTOSAR and ODX (Part 1)](https://cdn.vector.com/cms/content/know-how/_technical-articles/diagnostics/Diagnostics_Autosar_ODX_Part1_HanserAutomotive_201110_PressArticle_EN.pdf) - accessed 2026-12-25.
17. [KopherBit - AUTOSAR DEM / DCM / FiM: ECU diagnostic module architecture](https://kopherbit.com/en/knowledge/autosar-dem-dcm-fim-diagnostics/) - accessed 2026-12-25.
18. [DBC Utility - UDS DTCs explained: service 0x19 and the DTC status byte](https://dbcutility.com/blog/uds-dtc-0x19-status-byte/) - accessed 2026-12-25.
19. [AUTOXIUM - DTC and status byte decoder user guide](https://autoxium.com/tools/diagnostic/dtc-decoder/guide) - accessed 2026-12-25.
20. [SAE J2012-DA - Digital Annex of Diagnostic Trouble Code Definitions and Failure Type Byte Definitions](https://www.sae.org/standards/j2012da_202607-digital-annex-diagnostic-trouble-code-definitions-failure-type-byte-definitions) - accessed 2026-12-25.
21. [ocsaly - Six-Digit VW Fault Codes: The DTC Failure Type Byte](https://ocsaly.com/dtc-failure-type-byte/) - accessed 2026-12-25.
22. [SAE J1979 - E/E Diagnostic Test Modes](https://saemobilus.sae.org/standards/j1979_199709-e-e-diagnostic-test-modes) - accessed 2026-12-25.
23. [SAE J1979-2 preview - OBDonUDS services](https://avadocuments2026.com/preview/sae-j1979-2-202604.pdf) - accessed 2026-12-25.
24. [ETAS - OBDonCAN (SAE J1979 / ISO 15031-5 on ISO 15765-4)](https://docs.etas.com/inca/docs/V7.6/EN/Subsystems/ODX/Content/Topics/OBDonCAN.htm) - accessed 2026-12-25.
25. [Wikipedia - OBD-II PIDs](https://en.wikipedia.org/wiki/OBD-II_PIDs) - accessed 2026-12-25.
26. [obd2pid - OBD standards](https://obd2pid.com/standards) - accessed 2026-12-25.
27. [x-engineer - On-Board Diagnostics (OBD) modes of operation](https://x-engineer.org/on-board-diagnostics-obd-modes-operation-diagnostic-services/) - accessed 2026-12-25.
28. [ISO 14229-7:2022 sample PDF - UDSonLIN](https://cdn.standards.iteh.ai/samples/81381/2ff0bb813f9747e5a9ad1c4847b50615/ISO-14229-7-2022.pdf) - accessed 2026-12-25.
29. [VW J519 Body Control Module: Faults, Testing and Coding](https://ocsaly.com/vw-j519-body-control-module) - accessed 2026-12-25.
30. [Snap-on - Body Electrical Operation and Testing](https://snapon.com/EN/UK/Diagnostics/News-Centre/technical-focus/body-electrical-operation-and-testing) - accessed 2026-12-25.
31. [UDS Data Parameter - Ducal Blog](https://lexma1412.github.io/2024/05/31/UDS_DataParameter.html) - accessed 2026-12-25.
