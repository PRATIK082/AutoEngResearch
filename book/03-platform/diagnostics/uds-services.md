# UDS Services and Diagnostic Transports (ISO 14229)

Unified Diagnostic Services (UDS) is the application-layer diagnostic protocol defined by ISO 14229-1. A diagnostic tester acts as the client and one or more ECUs act as servers: the tester sends a request service identifier (SID) and parameters, and the server answers with a positive response, a negative response, or no response when the request suppresses it. ISO 14229-2 defines session-layer services and timing; transport bindings carry UDS over CAN (ISO-TP, ISO 15765-2), IP (DoIP, ISO 13400-2) and LIN (UDSonLIN, ISO 14229-7) ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html)).

This page covers the service set requested for the handbook, the transport layers, the tester-to-ECU session sequence and how body ECUs use diagnostics. DTC encoding, the status byte, snapshots, aging and AUTOSAR DEM/DCM are covered in [DTC and AUTOSAR DEM/DCM](dtc-and-dem.md); the platform overview is in [Diagnostics Platform](README.md).

## 1. Protocol Model, Message Format, and Timing

**Normative (ISO 14229-1):**

- A request message starts with the request SID. A positive response starts with the response SID, which is the request SID + 0x40 (for example 0x22 -> 0x62, 0x2E -> 0x6E, 0x31 -> 0x71).
- A negative response is always three bytes: `0x7F`, the request SID and a negative response code (NRC), for example `7F 27 35` = SecurityAccess, invalidKey.
- When a service has a subfunction byte, bits 6-0 carry the subfunction and bit 7 is `suppressPosRspMsgIndicationBit` (0x80). Setting bit 7 suppresses the positive response; the server still sends a negative response if the request fails. For example `3E 80` keeps a session alive without a reply.
- Addressing can be physical (one client to one server) or functional (one client to several servers); a server shall not send a negative response to a functional request that it does not support, unless configured otherwise by the OEM.
- Example: `22 F1 90` reads the VIN DID; positive response `62 F1 90` followed by the 17-byte VIN. Example: `10 03` enters the extended diagnostic session; positive response `50 03 00 32 01 F4` reports P2Server_max = 0x0032 = 50 ms and P2*Server_max = 0x01F4 x 10 ms = 5000 ms.

**Timing rules that matter in practice:**

| Timer / parameter | Default per ISO 14229-1 | Meaning |
|---|---|---|
| P2Server_max | 50 ms | Maximum time from the end of the request until the first response (positive, negative, or NRC 0x78) |
| P2*Server_max | 5000 ms | Additional time allowed for the final response after a negative response with NRC 0x78 requestCorrectlyReceived-ResponsePending |
| S3Server | 5000 ms | Inactivity time before a server in a non-default session returns to the default session |
| S3Client | 2000 ms default | Interval at which a tester sends TesterPresent to refresh S3Server |

Sources: [py-uds Time Parameters](https://uds.readthedocs.io/en/stable/pages/knowledge_base/time_parameters.html), [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html). The values in a `50 <session>` positive response are the server's values for that session; testers add their own margin for bus and gateway delays. NRC 0x78 is not a failure: it tells the tester to wait within P2*Server_max, and the server may send it again if it still needs time.

**Common negative response codes (NRCs):**

| NRC | Name | Meaning in practice |
|---|---|---|
| 0x11 | serviceNotSupported | SID is not implemented at all |
| 0x12 | subFunctionNotSupported | SID exists but the subfunction is unknown |
| 0x13 | incorrectMessageLengthOrInvalidFormat | Wrong request length or malformed parameters |
| 0x22 | conditionsNotCorrect | Preconditions are not met (speed, voltage, state, prerequisites) |
| 0x24 | requestSequenceError | Service called out of order (for example sendKey without requestSeed, or 0x36 without 0x34) |
| 0x31 | requestOutOfRange | Unknown DID, RID or parameter value |
| 0x33 | securityAccessDenied | The required security level is not unlocked |
| 0x34 | authenticationRequired | A successful 0x29 Authentication is required |
| 0x35 | invalidKey | The key sent by SecurityAccess is wrong |
| 0x36 | exceedNumberOfAttempts | Too many invalid keys; the ECU is locked |
| 0x37 | requiredTimeDelayNotExpired | The lockout delay has not elapsed yet |
| 0x70 | uploadDownloadNotAccepted | RequestDownload or RequestUpload cannot be accepted |
| 0x71 | transferDataSuspended | The transfer was suspended |
| 0x72 | generalProgrammingFailure | Programming operation failed |
| 0x73 | wrongBlockSequenceCounter | The blockSequenceCounter in 0x36 is not the expected value |
| 0x78 | requestCorrectlyReceived-ResponsePending | Request is being processed; wait up to P2*Server_max |
| 0x7E | subFunctionNotSupportedInActiveSession | Subfunction is not allowed in the current session |
| 0x7F | serviceNotSupportedInActiveSession | Service is not allowed in the current session |
| 0x92 | voltageTooHigh | Supply voltage is above the allowed range |
| 0x93 | voltageTooLow | Supply voltage is below the allowed range |

Sources: [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html), [AUTOSAR CP SWS Diagnostic Communication Manager R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (NRC 0x34 in the access-rights check, section 7.2.4.2).

## 2. Diagnostic Sessions and Keep-Alive

**Normative (ISO 14229-1):** A server is always in exactly one diagnostic session. After reset it is in the default session (0x01). DiagnosticSessionControl (0x10) switches sessions. Each session enables a different set of services and identifiers and carries its own timing parameters. In any non-default session, S3Server runs; if it expires without a request, the server returns to the default session. Any diagnostic request refreshes S3Server, which is why a tester that has nothing to send uses TesterPresent (0x3E, `3E 00`, or `3E 80` to suppress the reply).

| Session type | Value | Typical use | Typical services (illustrative; ECU-specific) |
|---|---|---|---|
| defaultSession | 0x01 | After reset; fallback session | 0x22, 0x19, 0x14 (where allowed), 0x3E |
| programmingSession | 0x02 | Firmware download or upload via bootloader | 0x27, 0x34, 0x35, 0x36, 0x37, 0x31 erase/check, 0x11 |
| extendedDiagnosticSession | 0x03 | Workshop, coding, actuator tests, routines | 0x22, 0x2E, 0x27, 0x2F, 0x31, 0x28, 0x85, 0x19, 0x14 |
| safetySystemDiagnosticSession | 0x04 | Safety-system functions | OEM/supplier-specific; rarely relevant to ordinary body functions |
| vehicle manufacturer specific | 0x40-0x5F | OEM-defined sessions | OEM-defined |
| system supplier specific | 0x60-0x7E | Supplier-defined sessions | Supplier-defined |

Session values and ranges are defined in ISO 14229-1 (see [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html) and [AutoST: Diagnostic session](https://auto-st.com/glossary/diagnostic-session)). The service-to-session mapping in the table is **illustrative**: actual availability is configured by the OEM and is commonly distributed as ODX/PDX data.

**Security and session coupling:** unlocking a security level is tied to the active diagnostic session. A session change, the S3Server timeout or an ECU reset re-locks security; the protected service then has to be requested again after a new unlock sequence ([Simvik: UDS security, routines and reset](https://simvik.com/learn/uds-security-routines)). Do not assume that a tester stays unlocked after `10 01`, after 5 s of silence or after `11 01`.

## 3. UDS Service Overview

The table lists the services required for this handbook. "Typical access" is the common OEM pattern, not a normative rule for every ECU; the standard lets the OEM restrict services by session and security level.

| SID (RSID) | Service | Purpose and key parameters | Typical session / access | Typical body-ECU use |
|---|---|---|---|---|
| 0x10 (0x50) | DiagnosticSessionControl | Change session: 0x01 default, 0x02 programming, 0x03 extended, 0x04 safety system; positive response carries P2Server_max and P2*Server_max | Always accepted; non-default sessions need S3 keep-alive | Enter extended for coding/tests, programming for flash |
| 0x11 (0x51) | ECUReset | 0x01 hardReset, 0x02 keyOffOnReset, 0x03 softReset, 0x04 enableRapidPowerShutDown (response adds powerDownTime in seconds), 0x05 disableRapidPowerShutDown | Typically extended; preconditions OEM-defined | Reboot after coding or flash; rapid power-down control on battery-fed ECUs |
| 0x14 (0x54) | ClearDiagnosticInformation | Clear DTCs for a 3-byte groupOfDTC: 0xFFFFFF all, 0xFFFF33 emissions, 0xFFFFD0 safety, 0xFFFFFE VOBD; optional MemorySelection byte since ISO 14229-1:2020 | Extended or OEM session; conditions may apply | Erase fault memory after repair; also deletes snapshot and extended data |
| 0x19 (0x59) | ReadDTCInformation | Read DTCs and related data; reportType selects count, status list, snapshot, extended data, severity, FDC or permanent DTC | Usually default and extended | Read body DTCs with status, freeze frame and extended data |
| 0x22 (0x62) | ReadDataByIdentifier | Read one or more data records identified by 16-bit DIDs | Usually default | VIN, part number, software version, supply voltage, switch and actuator states |
| 0x2E (0x6E) | WriteDataByIdentifier | Write a data record identified by a 16-bit DID | Typically extended plus security, with conditions | Variant coding, bulb type, one-touch window, seat memory configuration |
| 0x27 (0x67) | SecurityAccess | Seed/key unlock: odd subfunction requestSeed (0x01, 0x03, ...), even sendKey = requestSeed subfunction + 1; NRC 0x35, 0x36, 0x37 | Extended or programming, before protected services | Protect coding, actuator tests, routines and flashing |
| 0x28 (0x68) | CommunicationControl | Switch reception/transmission of message classes: controlType 0x00 enableRxAndTx, 0x01 enableRxDisableTx, 0x02 disableRxEnableTx, 0x03 disableRxAndTx, 0x04/0x05 enhanced address variants; communicationType 0x01 normal, 0x02 network management, 0x03 both, with subnet in the high nibble | Typically extended; normal communication is restored on session end or reset | Silence normal and NM traffic during programming to reduce bus load |
| 0x2F (0x6F) | InputOutputControlByIdentifier | Temporarily override an input, internal value or output identified by a DID: parameter 0x00 returnControlToECU, 0x01 resetToDefault, 0x02 freezeCurrentState, 0x03 shortTermAdjustment with controlState and optional controlEnableMask | Typically extended plus security and preconditions | Actuator tests: flash a lamp, lock/unlock a door, move a window or seat, run a wiper |
| 0x31 (0x71) | RoutineControl | Start, stop or query a routine: 0x01 startRoutine, 0x02 stopRoutine, 0x03 requestRoutineResults; 16-bit routine identifier (RID); optional routineControlOptionRecord and routineStatusRecord | Typically extended or programming, often with security and preconditions | Window normalisation, seat or sunroof calibration, lamp self-test, memory erase/check |
| 0x34 (0x74) | RequestDownload | Start a client-to-server transfer: dataFormatIdentifier, addressAndLengthFormatIdentifier, memoryAddress, memorySize; positive response returns lengthFormatIdentifier and maxNumberOfBlockLength | Programming session, security, voltage and standstill conditions | Bootloader firmware download to a body ECU |
| 0x35 (0x75) | RequestUpload | Start a server-to-client transfer with the same parameter shape as 0x34 | Programming or extended, security | Read back memory or calibration data (less common) |
| 0x36 (0x76) | TransferData | Transfer one block; blockSequenceCounter starts at 0x01, increments per block and wraps from 0xFF to 0x00; followed by the data record | Programming session | Carries firmware blocks |
| 0x37 (0x77) | RequestTransferExit | End the transfer; optional transferRequestParameterRecord | Programming session | Close a download or upload |
| 0x3E (0x7E) | TesterPresent | Keep-alive with zeroSubFunction 0x00; set bit 7 (for example `3E 80`) to suppress the positive response | Any session; required in non-default sessions | Hold the extended session open during long routines and actuator tests |
| 0x85 (0xC5) | ControlDTCSetting | Suspend or resume updating of DTC status bits: 0x01 on, 0x02 off; optional DTCSettingControlOptionRecord | Typically extended or programming | Avoid false DTCs while bus traffic is disabled during programming; restore afterwards |

Sources: [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html), [ISO 14229-1:2020 sample](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf) and [ISO 14229-1:2026 catalogue](https://www.iso.org/standard/87962.html); 0x28 communicationType layout from [AutoST: CommunicationControl 0x28](https://auto-st.com/glossary/communication-control-0x28).

**Other services defined in ISO 14229-1 (not detailed here):** 0x23 ReadMemoryByAddress, 0x29 Authentication (added in the 2020 edition), 0x2A ReadDataByPeriodicIdentifier, 0x2C DynamicallyDefineDataIdentifier, 0x38 RequestFileTransfer (file-based alternative for download/upload), 0x3D WriteMemoryByAddress, 0x83 AccessTimingParameter (withdrawn in ISO 14229-1:2020), 0x84 SecuredDataTransmission, 0x86 ResponseOnEvent and 0x87 LinkControl. Service identifier ranges 0x01-0x0F and 0x41-0x4F are reserved for ISO 15031-5 / SAE J1979 OBD services ([Wikipedia: Unified Diagnostic Services](https://en.wikipedia.org/wiki/Unified_Diagnostic_Services), [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html)).

## 4. Service Groups in Detail

### 4.1 Diagnostic and communication management (0x10, 0x11, 0x27, 0x28, 0x3E, 0x85)

- **ECUReset (0x11).** The server performs the requested reset before or after sending the positive response; sending the response before resetting is the recommended practice because the server cannot answer after it reboots. Subfunction 0x04 enableRapidPowerShutDown adds a powerDownTime byte to the response (0x00-0xFE seconds, 0xFF = failure or unavailable), which is intended for battery-fed ECUs that stay on KL30 after ignition-off ([py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html), [AutoST: ECUReset 0x11](https://auto-st.com/glossary/ecu-reset-0x11)).
- **TesterPresent (0x3E).** It performs no diagnostic action; it keeps the non-default session alive by refreshing S3Server. Testers send it periodically, typically every 2 s with a 5000 ms S3Server, and suppress the positive response to avoid unnecessary bus traffic.
- **CommunicationControl (0x28).** controlType selects which directions are enabled; communicationType selects normal application messages (0x01), network management messages (0x02) or both (0x03), with the subnet in the high nibble (0x0 = all connected networks). During flashing, testers commonly broadcast `28 03 01` to silence normal traffic, then restore `28 00 01`. Communication control is tied to the session and is dropped on return to the default session or reset ([AutoST: CommunicationControl 0x28](https://auto-st.com/glossary/communication-control-0x28)).
- **ControlDTCSetting (0x85).** `85 02` stops DTC status updates and `85 01` resumes them. It is normally paired with 0x28 during programming so that ECUs do not store spurious no-communication DTCs while application messages are suppressed. It must be restored afterwards, and using it to hide real faults is a misuse (engineering guidance).

### 4.2 Identification, coding, actuator control and routines (0x22, 0x2E, 0x2F, 0x31)

**ReadDataByIdentifier (0x22)** returns the data record stored under each requested 16-bit DID. A server may allow several DIDs in one request and answers with the DID and its data for each one it can satisfy. **WriteDataByIdentifier (0x2E)** writes the data record for one DID and answers `6E <DID>`; in body ECUs it is used for variant coding and configuration and is normally protected by session, security and conditions (for example voltage, standstill, vehicle variant). The server application can check the current security level per DID, so a DID may be readable at one security level and writable only at another ([AUTOSAR CP SWS Dcm](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), section 7.3.4.3.3).

**Standard DIDs commonly implemented (selection):**

| DID | Name | Typical content |
|---|---|---|
| 0xF186 | ActiveDiagnosticSession | Currently active diagnostic session |
| 0xF187 | vehicleManufacturerSparePartNumber | Spare part number assigned by the vehicle manufacturer |
| 0xF188 | vehicleManufacturerECUSoftwareNumber | ECU software number assigned by the vehicle manufacturer |
| 0xF189 | vehicleManufacturerECUSoftwareVersionNumber | ECU software version number assigned by the vehicle manufacturer |
| 0xF18A | systemSupplierIdentifier | Identification of the ECU supplier |
| 0xF18B | ECUManufacturingDate | Manufacturing date |
| 0xF18C | ECUSerialNumber | Unique ECU serial number |
| 0xF190 | VIN | Vehicle Identification Number (17 bytes) |
| 0xF191 | vehicleManufacturerECUHardwareNumber | Hardware number assigned by the vehicle manufacturer |
| 0xF192 | systemSupplierECUHardwareNumber | Hardware number assigned by the supplier |
| 0xF193 | systemSupplierECUHardwareVersionNumber | Hardware version assigned by the supplier |

DID names and codes: [py-uds Data Identifiers](https://uds.readthedocs.io/en/stable/pages/knowledge_base/did.html). OEM/supplier-specific DIDs carry live data, coding parameters and actuator control; their meaning and ranges are defined in the OEM diagnostic specification or ODX database, not in the standard.

**InputOutputControlByIdentifier (0x2F)** temporarily overrides an input, internal value or output addressed by a DID. `2F <DID> 03 <value>` requests a short-term adjustment (for example lamp on/off, lock/unlock, window down, seat motor run); the positive response `6F <DID> 03 <current state>` reports the resulting control state. `2F <DID> 00` returns control to the ECU. Control must not persist forever: on session end, S3Server timeout or reset the ECU must resume normal control (engineering requirement; verify per ECU). In body ECUs 0x2F is the classical "actuator test" or "component test" seen in workshop testers ([py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html), [Snap-on: Body Electrical Operation and Testing](https://snapon.com/EN/UK/Diagnostics/News-Centre/technical-focus/body-electrical-operation-and-testing)).

**RoutineControl (0x31)** starts (0x01), stops (0x02) or queries (0x03) a routine identified by a 16-bit RID. Option bytes carry routine parameters and the positive response carries optional status bytes. Body examples include window normalisation after battery disconnect, seat/memory calibration, sunroof learning, lamp self-test, sensor zeroing, and erase/check routines used before and after firmware download. Routine identifiers and status results are OEM-defined.

### 4.3 Fault memory services (0x14, 0x19)

ReadDTCInformation (0x19) uses a reportType to request different views of fault memory. The most used report types are listed below; the complete ISO 14229-1 list includes more report types and was extended in ISO 14229-1:2020.

| reportType | Name | Purpose |
|---|---|---|
| 0x01 | reportNumberOfDTCByStatusMask | Number of DTCs matching a DTCStatusMask |
| 0x02 | reportDTCByStatusMask | DTC and status byte for every DTC matching a status mask |
| 0x03 | reportDTCSnapshotIdentification | Which snapshot (freeze frame) records exist |
| 0x04 | reportDTCSnapshotRecordByDTCNumber | Read snapshot record(s) for one DTC (record number 0x01-0xFE, or 0xFF for all) |
| 0x05 | reportDTCStoredDataByRecordNumber | Read stored data by record number |
| 0x06 | reportDTCExtDataRecordByDTCNumber | Read extended data record(s) for one DTC |
| 0x07 | reportNumberOfDTCBySeverityMaskRecord | Count DTCs matching a severity mask and status mask |
| 0x08 | reportDTCBySeverityMaskRecord | DTC, severity, functional unit and status matching severity/status masks |
| 0x09 | reportSeverityInformationOfDTC | Severity information for one DTC |
| 0x0A | reportSupportedDTC | All DTCs supported by the server with their status |
| 0x0B | reportFirstTestFailedDTC | First DTC that failed a test |
| 0x0C | reportFirstConfirmedDTC | First confirmed DTC |
| 0x0D | reportMostRecentTestFailedDTC | Most recently failed DTC |
| 0x0E | reportMostRecentConfirmedDTC | Most recently confirmed DTC |
| 0x14 | reportDTCFaultDetectionCounter | Fault detection counter for DTCs that have not yet set status bits |
| 0x15 | reportDTCWithPermanentStatus | DTCs with permanent status (regulatory concept) |
| 0x16 | reportDTCExtDataRecordByRecordNumber | Extended data record(s) by record number |
| 0x17-0x19 | reportUserDefMemory... | User-defined fault memory variants of status, snapshot and extended data reports |
| 0x1A | reportSupportedDTCExtDataRecord | Supported extended data record numbers (introduced in ISO 14229-1:2020) |
| 0x42 | reportWWHOBDDTCByMaskRecord | World-Wide Harmonized OBD DTC record (introduced in ISO 14229-1:2020) |

Report types 0x0F-0x13 (mirror memory and emissions OBD status mask reports) were withdrawn in ISO 14229-1:2020. Sources: [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html), [ISO 14229-1:2020 sample](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf). For the DTC status byte and the difference between pending, confirmed and permanent DTCs see [DTC and AUTOSAR DEM/DCM](dtc-and-dem.md).

**Status mask semantics (normative):** a DTC matches the DTCStatusMask when `(statusOfDTC AND DTCStatusMask) != 0`. The response always includes a DTCStatusAvailabilityMask (the status bits the server supports; unsupported bits read 0), and report types 0x07/0x08/0x09 also return severity information and the server's severity availability mask. Read the availability mask before interpreting a status byte from a new ECU.

**ClearDiagnosticInformation (0x14)** clears the DTCs in a group (0xFFFFFF all DTCs, 0xFFFF33 emissions, 0xFFFFD0 safety, 0xFFFFFE VOBD) and deletes related snapshot and extended data; ISO 14229-1:2020 added an optional MemorySelection byte to select a specific DTC memory. Clearing resets status bits, so a freshly cleared DTC typically reports testNotCompletedSinceLastClear and testNotCompletedThisOperationCycle set (for example status 0x50), and readiness monitors are affected on OBD systems. Some ECUs accept 0x14 only in the extended session or only when conditions are met and otherwise answer NRC 0x22 conditionsNotCorrect, so read snapshots and extended data before clearing ([py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html), [DBC Utility: UDS DTCs explained](https://dbcutility.com/blog/uds-dtc-0x19-status-byte/)).

### 4.4 Programming services (0x34, 0x35, 0x36, 0x37)

The upload/download functional unit transfers data blocks between tester and server:

- **RequestDownload (0x34)** tells the server that the client wants to write `memorySize` bytes starting at `memoryAddress`. The `dataFormatIdentifier` (DFI) has the compression method in the high nibble and the encryption method in the low nibble; 0x00 means no compression and no encryption. The `addressAndLengthFormatIdentifier` (ALFID) gives the byte width of memorySize in the high nibble and of memoryAddress in the low nibble. The positive response `74 <lengthFormatIdentifier> <maxNumberOfBlockLength>` reports the maximum size of a complete TransferData request, including the 0x36 SID and the blockSequenceCounter byte (so usable payload per block is maxNumberOfBlockLength minus 2).
- **RequestUpload (0x35)** has the same structure for a server-to-client transfer; its positive response is `75`.
- **TransferData (0x36)** carries one block. The blockSequenceCounter starts at 0x01 for the first block after RequestDownload or RequestUpload, increments for each block, and wraps from 0xFF to 0x00. The positive response `76 <BSC>` echoes the counter; a wrong counter is rejected with NRC 0x73 wrongBlockSequenceCounter.
- **RequestTransferExit (0x37)** ends the transfer; the positive response is `77`, optionally with a transferRequestParameterRecord. RequestFileTransfer (0x38) is an optional file-based alternative.

Sources: [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html), [Vector Flash Bootloader Technical Reference](https://cdn.vector.com/cms/content/products/Flash_Bootloader/Docs/Vector_Flash_Bootloader_Technical_Reference.pdf), [UDS Simulator: 0x34 RequestDownload](https://udssimulator.com/docs/sid_0x34). Transfer errors use NRCs 0x70-0x73; voltage conditions use 0x92 voltageTooHigh and 0x93 voltageTooLow.

**Typical programming flow (illustrative; the real sequence, addresses and routines come from the OEM specification):**

1. Optional pre-programming with functional addressing: read/prepare, then `28 03 01` to disable normal communication and `85 02` to suspend DTC setting on the relevant ECUs.
2. `10 02` to enter the programming session on the target ECU; the application jumps to the bootloader where that is the architecture.
3. `27` seed/key to unlock the programming security level.
4. `31` erase or pre-check routines if used, then `34` RequestDownload, repeated `36` TransferData blocks, and `37` RequestTransferExit.
5. `31` check/verify routine (checksum, signature, dependencies), then `11 01` hard reset to start the new software.
6. Restore communication (`28 00 01`) and DTC setting (`85 01`) on the ECUs that were silenced.

If the transfer is interrupted, the bootloader must remain recoverable (for example a valid boot block, a retry procedure, or a recovery session). Do not assume a flashing session can always be completed without a power cycle; verify the ECU's recovery procedure in the diagnostic specification.

## 5. SecurityAccess (0x27) and Authentication (0x29)

### 5.1 How SecurityAccess works (normative ISO 14229-1 behaviour)

1. The tester sends `27 <requestSeed>` for a security level, for example `27 01` for level 1. Odd subfunctions 0x01, 0x03, ... are requestSeed values; the matching sendKey value is always requestSeed + 1 (0x02, 0x04, ...). Vehicle-manufacturer levels use the low range; supplier-specific levels use the upper range; 0x5F/0x60 are reserved for end-of-life activation of pyrotechnic devices (ISO 26021-2).
2. The server answers `67 <requestSeed> <seed>`. If the level is already unlocked, it answers with an all-zero seed of the configured seed length, which tells the tester that no key is needed.
3. The tester computes the key from the seed with the secret algorithm and sends `27 <sendKey> <key>`.
4. The server compares the key and answers `67 <sendKey>` when it matches. Only one security level is active at a time; unlocking another level replaces the previous one. A wrong key (NRC 0x35 invalidKey) requires the tester to start again with requestSeed.
5. Optional OEM behaviour: an attempt counter locks the level after a configured number of wrong keys (NRC 0x36 exceedNumberOfAttempts) and starts a delay timer during which seed requests are rejected with NRC 0x37 requiredTimeDelayNotExpired. Security state is lost on session change, S3Server timeout or reset.

Sources: [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html), [Simvik: UDS security, routines and reset](https://simvik.com/learn/uds-security-routines), [MK4-Wiki: Security Access 0x27 quoting ISO 14229-1](https://mk4-wiki.denkdose.de/artikel/can-bus/protokolle/uds/sid_27).

### 5.2 Why 0x27 is weak by itself

0x27 is a one-off, unidirectional unlock: the ECU never authenticates the tester's identity, the tester never authenticates the ECU, and the unlocked flag does not continuously authenticate later messages. Once the seed/key algorithm is known, any tool that can reach the ECU can repeat the unlock. Published analyses document these deployment weaknesses:

| Weakness | What goes wrong | Hardening direction |
|---|---|---|
| Static or low-entropy seed | Same or predictable seed each time; a captured seed/key pair can be replayed | Fresh seed from a cryptographic random source, never all-zero for a locked level |
| Simple key derivation | key = seed XOR constant, addition, rotation or small lookup table; algorithm recovered from a few pairs | Real cryptographic challenge-response with per-ECU keys or certificates |
| Shared algorithm across an ECU family | Reverse-engineering one ECU unlocks the whole family | Key diversification per ECU, protected key storage, HSM/secure element |
| No attempt counter or delay | Unlimited wrong keys can be sent at full speed | Attempt counter and delay persisted across resets; NRC 0x36/0x37 |
| Default or reused keys | Guessable factory keys work across variants | Per-vehicle/per-ECU provisioning and key rotation |
| Session not bound | Unlock remains valid or can be replayed without continuous authentication | Bind rights to authenticated identity; use 0x29 Authentication |

Sources: [ACM: Formal Security Analysis of Vehicle Diagnostic Protocols](https://dl.acm.org/doi/fullHtml/10.1145/3600160.3600184), [Diadrom: UDS 0x29 authentication and ISO 21434](https://diadrom.com/insights/securing-the-diagnostic-channel), [AutoST: SecurityAccess seed/key weaknesses](https://auto-st.com/insights/security-access-seed-key-weaknesses), [AutoSifu: UDS diagnostics security and 0x27](https://www.autosifu.com/insights/uds-security-0x27).

### 5.3 Authentication (0x29) and the ISO/SAE 21434 link

ISO 14229-1:2020 introduced **Authentication (0x29)** to address diagnostic cybersecurity. It supports certificate-based authentication with PKI certificate exchange (APCE: the tester presents an X.509 certificate validated against a trusted CA and proves possession of the private key with a signed challenge) and challenge-response authentication (ACR) with pre-installed keys where full PKI is impractical. Authentication can be mutual, rights and roles can be bound to the authenticated identity, and a compromised tester credential can be revoked ([Diadrom: UDS 0x29 authentication and ISO 21434](https://diadrom.com/insights/securing-the-diagnostic-channel), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html)). It is optional for an ECU: **assumption** - legacy body ECUs typically still rely on 0x27 unless their diagnostic specification states otherwise.

**Link to ISO/SAE 21434:2021 and UNECE R155:**

- ISO/SAE 21434:2021 specifies engineering requirements for cybersecurity risk management over the lifecycle of road vehicle E/E systems, including concept (clause 9), product development (clause 10), operations and maintenance (clause 13) and threat analysis and risk assessment methods (clause 15). It is technology-agnostic and does not prescribe specific solutions ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html)).
- The diagnostic interface is an externally reachable asset: 0x27/0x29 gate access to coding, actuator control, routines and firmware download; 0x2E, 0x2F, 0x31 and 0x34-0x37 are the protected operations. A TARA should assess each ECU's diagnostic surface, the gateway routing rules, and whether the tester can reach the ECU functionally (one request to many ECUs) or physically.
- UNECE R155 requires a certified Cyber Security Management System (CSMS) for vehicle type approval; ISO/SAE 21434 is the de facto engineering framework used to evidence the required risk management ([UNECE R155](https://unece.org/sites/default/files/2021-03/R155e.pdf), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html)).
- Practical hardening beyond 0x27: use 0x29 where available, enable TLS on DoIP where supported (optional in ISO 13400-2), firewall diagnostic routing at the gateway, limit functional diagnostic requests, enforce session/security/preconditions for dangerous services, monitor and log diagnostic security events, and protect firmware with secure boot and signature verification.

## 6. CAN Transport: ISO-TP (ISO 15765-2)

ISO 15765-2 (ISO-TP, "DoCAN transport protocol and network layer services") carries diagnostic payloads larger than one CAN frame. It is used by UDSonCAN (ISO 14229-3) and by OBD on CAN (ISO 15765-4), on Classical CAN and CAN FD ([Linux Kernel: ISO 15765-2](https://docs.kernel.org/networking/iso15765-2.html)). Addressing can be normal (CAN identifier only), extended (CAN identifier plus first data byte) or mixed; physical addressing is 1-to-1 and functional addressing is 1-to-N.

| Frame type | PCI high nibble | PCI layout | Payload per frame (classic CAN, normal addressing) |
|---|---|---|---|
| Single Frame (SF) | 0x0 | 0x0L | Up to 7 bytes; length L in the low nibble; no flow control |
| First Frame (FF) | 0x1 | 0x1L LL | 12-bit total message length (8-4095 bytes) plus the first 6 payload bytes |
| Consecutive Frame (CF) | 0x2 | 0x2S | Up to 7 bytes; sequence number S starts at 1, counts to 15, wraps to 0 |
| Flow Control (FC) | 0x3 | 0x3F BS ST | No payload: flow status F (0 continue to send, 1 wait, 2 overflow/abort), block size BS (0 = send remaining frames without another FC), separation time minimum STmin |

- The FF length is the length of the whole message, not of that frame; the receiver uses it to size its buffer and to know when the message is complete. The final CF is usually padded; padding bytes (commonly 0x00, 0xAA or 0xCC) are ignored beyond the declared length.
- STmin 0x00-0x7F means 0-127 ms between frames; 0xF1-0xF9 means 100-900 microseconds; other values are reserved ([Wikipedia: ISO 15765-2](https://en.wikipedia.org/wiki/ISO_15765-2), [Simvik: ISO-TP frames](https://simvik.com/learn/isotp-frames)).
- The sequence number is 4 bits: it can detect a dropped frame (a gap ends reception) but cannot tell which frame was lost. ISO-TP has no application acknowledgment; the UDS response (or a negative response) confirms application-level success, while ISO-TP timers (N_As, N_Ar, N_Bs, N_Cr) are separate from UDS P2/P2* timers.
- CAN FD frames carry up to 64 bytes; ISO 15765-2:2016 and later extend the SF/FF encoding for larger payloads, and the 2024 edition is the current specification. Classic CAN still limits FF length to 4095 bytes unless the CAN FD / extended format is used ([Wikipedia: ISO 15765-2](https://en.wikipedia.org/wiki/ISO_15765-2), [Linux Kernel: ISO 15765-2](https://docs.kernel.org/networking/iso15765-2.html)).

## 7. Ethernet Transport: DoIP (ISO 13400-2)

Diagnostics over Internet Protocol (DoIP) carries UDS PDUs over IP using TCP and UDP. ISO 13400-2:2025 (third edition) specifies unsecured and secured diagnostic communication between a client DoIP entity (external test equipment) and server DoIP entities in the vehicle. Mandatory features include IP address assignment, vehicle announcement and discovery, vehicle basic status retrieval (for example diagnostic power mode), connection establishment/maintenance and gateway control, routing to and from vehicle subcomponents, and error handling; optional features include DoIP entity status monitoring, TLS and DoIP entity firewall capabilities ([ISO 13400-2:2025](https://www.iso.org/standard/13400-2)).

**Transport and addressing:**

- UDP port 13400 is used for vehicle discovery and announcements; TCP port 13400 is used for diagnostic communication. The 2019 edition added an optional TLS variant on TCP port 3496 ([python-doipclient](https://python-doipclient.readthedocs.io/en/latest/), [CANExplorer: DoIP](https://akj7.github.io/CANExplorer/user-guide/doip)).
- Every DoIP message starts with an 8-byte generic header: 1-byte protocol version, 1-byte inverse protocol version, 2-byte payload type and 4-byte payload length.
- Diagnostic addressing uses 16-bit logical addresses, separate from IP addresses. External test equipment uses 0x0E00-0x0FFF; the gateway and ECUs use vehicle-manufacturer-specific ranges (for example 0x0001-0x0DFF) ([python-doipclient](https://python-doipclient.readthedocs.io/en/latest/), [DBC Utility: DoIP explained](https://dbcutility.com/blog/doip-explained-uds-over-ethernet)).
- A diagnostic message payload type 0x8001 contains the source logical address, target logical address and the UDS PDU. Example (illustrative): source 0x0E00, target 0x1001, UDS `22 F1 90` = read VIN.

| Payload type | Message | Transport |
|---|---|---|
| 0x0000 | Generic DoIP header negative acknowledge | UDP or TCP |
| 0x0001 | Vehicle identification request | UDP |
| 0x0002 | Vehicle identification request with EID | UDP |
| 0x0003 | Vehicle identification request with VIN | UDP |
| 0x0004 | Vehicle announcement / vehicle identification response | UDP |
| 0x0005 | Routing activation request | TCP |
| 0x0006 | Routing activation response | TCP |
| 0x0007 / 0x0008 | Alive check request / response | TCP |
| 0x4001 / 0x4002 | DoIP entity status request / response | UDP |
| 0x4003 / 0x4004 | Diagnostic power mode information request / response | UDP |
| 0x8001 | Diagnostic message (carries the UDS PDU) | TCP |
| 0x8002 / 0x8003 | Diagnostic message positive / negative acknowledgement | TCP |

Sources: [AUTOSAR CP SWS Diagnostic over IP](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) (supported payload types 0x0000-0x4003 and 0x8001), [Scapy DoIP layer](https://scapy.readthedocs.io/en/latest/api/scapy.contrib.automotive.doip.html) and [DBC Utility: DoIP explained](https://dbcutility.com/blog/doip-explained-uds-over-ethernet) (0x4004, 0x8002, 0x8003).

**Routing activation (normative ISO 13400-2 flow, AUTOSAR implementation details):**

1. The tester opens a TCP connection to port 13400 and sends payload type 0x0005 with its source address, an activation type and reserved/OEM-specific data.
2. The DoIP entity checks the source address, whether the connection or source address is already registered, the maximum number of tester connections and the activation type. Unsupported tester addresses, already-active connections and unsupported activation types get a non-success routing activation response code and the socket is closed; an OEM-specific authentication callback may be configured, with response codes for authentication failure (0x04), confirmation failure (0x05) and pending confirmation (0x11).
3. On success the entity answers payload type 0x0006 with routing activation response code 0x10 and the connection is registered and routing-active. Only then are diagnostic messages forwarded to the target logical address; messages before activation are discarded.
4. An alive check (0x0007/0x0008) detects dead tester connections; vehicle announcements (0x0004) are sent repeatedly on start-up or on request and carry VIN, logical address, EID, GID and further-action information.

Sources: [AUTOSAR CP SWS Diagnostic over IP](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) (requirements SWS_DoIP_00102 to SWS_DoIP_00113, 7.3.2.3), [AutoST: DoIP](https://auto-st.com/glossary/doip). The gateway routes UDS requests between DoIP and CAN/LIN sub-networks; an ECU behind a CAN gateway is reached by its logical address, and the gateway translates to the CAN identifier and ISO-TP. This makes the central gateway both a router and a security enforcement point.

## 8. LIN Transport: UDSonLIN (ISO 14229-7)

On LIN, the master node schedules all frames, so diagnostic communication is routed through it. UDSonLIN (ISO 14229-7:2022) specifies how UDS is carried over LIN: the LIN commander node (usually a body ECU such as the BCM) receives diagnostic requests from the backbone network (for example CAN with ISO-TP), routes them into the LIN cluster, and routes responses back. It implements the LIN transport protocol (ISO 17987-2) and acts as a diagnostic application-layer gateway for the tester ([ISO 14229-7:2022 sample](https://cdn.standards.iteh.ai/samples/81381/2ff0bb813f9747e5a9ad1c4847b50615/ISO-14229-7-2022.pdf)).

| LIN diagnostic concept | Detail |
|---|---|
| Diagnostic frames | Frame identifier 0x3C master request (master transmits header and response); 0x3D slave response (master transmits header, addressed slave transmits response) |
| NAD (Node Address for Diagnostics) | First byte of each diagnostic PDU: 0x00 go-to-sleep, 0x01-0x7D physical slave address, 0x7E functional address, 0x7F broadcast; 0x80-0xFF free/user-defined |
| LIN transport PDU | NAD + PCI (Single Frame 0x0, First Frame 0x1, Consecutive Frame 0x2) + payload; segmentation follows the ISO-TP style, controlled by the master's schedule rather than FC frames |
| Functional addressing | Functional requests use NAD 0x7E and Single Frames only; broadcast (0x7F) is normally not used for diagnostics because simultaneous slave responses can collide |
| Diagnostic classes (ISO 17987-3) | Class I and II slaves provide signal-based fault/sensor information in signal-carrying frames; the LIN commander node stores the associated DTCs. Class III slaves are independent diagnostic entities with UDS; the commander node routes requests and does not duplicate their diagnostic application |

Sources: [ISO 14229-7:2022 sample](https://cdn.standards.iteh.ai/samples/81381/2ff0bb813f9747e5a9ad1c4847b50615/ISO-14229-7-2022.pdf), [py-uds: Diagnostics over LIN](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html). A typical diagnostic setup has the LIN master acting as the client on behalf of the external tester and slave nodes acting as diagnostic servers; for class I/II slaves the master itself answers and stores the DTCs. Many body LIN slaves (switches, sensors, small motors) fall into the signal-based classes, so their faults appear as DTCs in the LIN master (for example a missing-message DTC) rather than in the slave ([ISO 14229-7:2022 sample](https://cdn.standards.iteh.ai/samples/81381/2ff0bb813f9747e5a9ad1c4847b50615/ISO-14229-7-2022.pdf)).

## 9. Protocol Mapping and Diagnostic Session Sequence

| Profile | Application | Transport / network | Data link / physical | Key standards |
|---|---|---|---|---|
| UDSonCAN | UDS (ISO 14229-1) | ISO-TP (ISO 15765-2) | CAN CC / CAN FD (ISO 11898-1/2) | ISO 14229-3, ISO 15765-2 |
| UDSonIP / DoIP | UDS (ISO 14229-1) | DoIP (ISO 13400-2) over TCP/UDP/IP | Automotive Ethernet | ISO 14229-5, ISO 13400-2 |
| UDSonLIN | UDS (ISO 14229-1) | LIN transport (ISO 17987-2) | LIN (ISO 17987-3/4) | ISO 14229-7 |
| OBD on CAN | SAE J1979 / ISO 15031-5 | ISO 15765-2 (ISO 15765-4) | CAN | ISO 15765-4, ISO 15031-5 |

The sequence below shows one diagnostic session from discovery to return to the default session. The gateway path is DoIP; the same UDS exchange applies after the gateway routes it over ISO-TP to a CAN body ECU. DIDs, RIDs and data values are illustrative unless marked as standard (0xF190 VIN; service IDs 0x10, 0x3E, 0x27, 0x22, 0x2E, 0x31, 0x19).

```mermaid
sequenceDiagram
    autonumber
    participant T as Tester (UDS client)
    participant G as Gateway (DoIP edge node)
    participant E as ECU (UDS server, Dcm)
    participant D as DEM fault memory
    participant A as Application SWC

    Note over T,G: DoIP discovery and routing activation
    T->>G: 0x0001 VehicleIdentificationRequest over UDP 13400
    G-->>T: 0x0004 VehicleAnnouncement with VIN and logical address
    T->>G: TCP connect port 13400
    T->>G: 0x0005 RoutingActivationRequest source 0x0E00
    G-->>T: 0x0006 RoutingActivationResponse code 0x10
    Note over T,E: UDS diagnostic session
    T->>E: 10 03 DiagnosticSessionControl extended
    E-->>T: 50 03 00 32 01 F4 P2 50 ms P2* 5000 ms
    T->>E: 3E 00 TesterPresent
    E-->>T: 7E 00
    T->>E: 27 01 requestSeed level 1
    E-->>T: 67 01 seed bytes
    T->>E: 27 02 sendKey
    E-->>T: 67 02 unlocked
    T->>E: 22 F1 90 ReadDataByIdentifier VIN
    E-->>T: 62 F1 90 VIN 17 bytes
    T->>E: 2E OEM_Coding_DID coding data
    E-->>T: 6E OEM_Coding_DID
    T->>E: 31 01 OEM_RID startRoutine window normalization
    E->>A: execute routine
    A-->>E: routine status
    E-->>T: 71 01 OEM_RID status
    T->>E: 19 02 08 ReadDTCInformation confirmed DTCs
    E->>D: read event memory
    D-->>E: DTC status and snapshot
    E-->>T: 59 02 availability mask and DTC records
    T->>E: 10 01 return to default session
    E-->>T: 50 01 00 32 01 F4
```

The sequence illustrates several normative behaviours: routing activation is required before diagnostic messages are forwarded on DoIP; a non-default session starts with the P2/P2* parameters returned by the ECU; security is unlocked for the active session; writing coding is done in the extended session after 0x27; routines can involve application software; DTC reads are served from the Dem fault memory through Dcm; returning to the default session ends the protected context and re-locks security. In a real run the tester also sends TesterPresent periodically (S3Client, typically every 2 s) between the shown requests.

## 10. How Body ECUs Use Diagnostics

Body ECUs are UDS servers for their own functions and gateways for their local LIN clusters. A typical body diagnostic profile (engineering **assumption**; confirm in the ECU diagnostic specification or ODX data) is:

| Service | Typical body-ECU support | Notes |
|---|---|---|
| 0x10, 0x3E, 0x11 | Yes | Sessions, keep-alive and reset after coding or fault repair |
| 0x22 | Yes | Identification, VIN/part/software version, live states, supply voltage |
| 0x2E | Yes for coding, with security and conditions | Variant coding, bulb type, comfort features |
| 0x27 | Yes for protected services | Coding, actuator tests, calibration routines; often legacy seed/key |
| 0x19, 0x14 | Yes | Fault memory read and clear; freeze frames and extended data |
| 0x2F | Yes, typically in extended session with security | Actuator tests for lamps, locks, windows, seats, wipers |
| 0x31 | Yes | Window normalisation, seat/sunroof calibration, self-test, memory routines |
| 0x28, 0x85 | Optional | Used mainly during programming of the body ECU |
| 0x34-0x37 | Bootloader only | Firmware download; not exposed by every LIN slave |

**Typical body fault monitors and their diagnostic use (examples are illustrative):**

| Body function | Example monitor | Typical failure type / DTC | Diagnostic use |
|---|---|---|---|
| Exterior or interior lamp output | Output current/voltage sense | 0x13 open circuit, 0x11 short to ground, 0x12 short to battery | Bulb-out warning or telltale; `2F` lamp test to verify output and wiring |
| Window or sunroof motor | Hall sensor transitions, motor current, movement timeout | 0x65 too few transitions/events, 0x96 component internal failure, 0x13/0x16 supply-related | Read live position/current via 0x22; normalise position with 0x31; inhibit auto-close via FiM while the fault is active |
| Door lock / door ajar | Lock feedback switch, movement timeout | 0x64 signal plausibility failure, 0x07 mechanical failure | `2F` lock/unlock test; check switch states via 0x22 |
| LIN slave (switch, sensor, motor) | Missing periodic frame or checksum/error counter | 0x87 missing message or a network U-code stored in the LIN master | Master stores the DTC; check slave supply, LIN wire and connectors; class III slaves can be queried through their NAD |
| Switch or sensor input | Stuck or implausible signal | 0x23 signal stuck low, 0x24 signal stuck high, 0x2F signal erratic | Compare raw and debounced states via 0x22 |
| Supply voltage | Voltage monitor | 0x16 below threshold, 0x17 above threshold | Snapshot battery voltage; block routines, coding and flash when out of range |

Failure type byte examples follow SAE J2012-DA / ISO 15031-6 conventions ([AUTOXIUM DTC decoder guide](https://autoxium.com/tools/diagnostic/dtc-decoder/guide), [SAE J2012-DA](https://www.sae.org/standards/j2012da_202607-digital-annex-diagnostic-trouble-code-definitions-failure-type-byte-definitions)); the exact monitor thresholds and DTC values are OEM-defined. Field-practice examples show the same patterns: an open lamp circuit or lamp short is stored by the body controller, and a shorted LIN wire makes every slave on that branch produce a no-communication fault in the master ([VW J519 Body Control Module faults](https://ocsaly.com/vw-j519-body-control-module), [Snap-on: Body Electrical Operation and Testing](https://snapon.com/EN/UK/Diagnostics/News-Centre/technical-focus/body-electrical-operation-and-testing)).

**Power modes and wake-up.** Body ECUs are often battery-fed (KL30) with a wake input (KL15 or network wake). Diagnostic traffic through the gateway must wake the target ECU and keep it awake; when the tester disappears, S3Server expires, the session falls back to default and the ECU can go back to sleep according to its communication requirements. AUTOSAR Dcm DSL indicates active/inactive diagnostic communication to ComM and guarantees the communication behaviour required by ComM ([AUTOSAR CP SWS Dcm](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), section 7.2.4.1). ECUReset subfunction 0x04/0x05 and body power-down behaviour matter in end-of-line and transport modes where quick sleep is required.

**Coding and service routines.** Body ECUs commonly keep variant coding (equipment, bulb type, comfort options), calibration and learned positions in NvM. Coding is written with 0x2E after unlocking the relevant security level, validated (range, dependencies, vehicle variant), and usually followed by a reset or a commit routine. Initialisation routines (0x31) are needed after battery disconnection or part replacement: window normalisation restores the anti-pinch reference, seat and sunroof calibration relearn end stops, and mirror or sensor routines zero their references. After replacing a LIN slave, the master may need re-addressing or configuration via its NAD.

**ODX-driven diagnostics.** The tester needs the DID/RID/DTC definitions, encoding, sessions and security levels to talk to body ECUs. These are described in ODX/PDX databases (ISO 22901) or supplier CDD files; AUTOSAR Dcm configuration is generated from the same diagnostic description. Without the matching ODX version, a tester may send a valid request to the wrong ECU variant and receive NRC 0x31 requestOutOfRange or 0x22 conditionsNotCorrect ([Vector: Diagnostics with AUTOSAR and ODX](https://cdn.vector.com/cms/content/know-how/_technical-articles/diagnostics/Diagnostics_Autosar_ODX_Part1_HanserAutomotive_201110_PressArticle_EN.pdf)).

## 11. Safety and Security Considerations

**Safety:**

- Actuator tests (0x2F) and routines (0x31) can move locks, windows, sunroof, seats, wipers and lamps. They must be gated by preconditions (for example vehicle standstill, ignition state, supply voltage, session and security level); an ECU that cannot satisfy them answers NRC 0x22 conditionsNotCorrect. The exact preconditions are OEM-defined; treating them as mandatory design inputs is engineering guidance.
- Never bypass anti-pinch, obstruction detection or lock safety logic during diagnostic actuator tests. Returning control with `2F <DID> 00` and losing control automatically on session end, S3 timeout or reset limits exposure; an output should fail to a safe state if the tester stops sending keep-alive requests.
- Clearing DTCs (0x14) and suspending DTC updates (0x85) can hide real faults. Restrict 0x14/0x85 to the sessions and conditions intended by the OEM, restore 0x85 01 after programming, and do not use 0x85 to mask safety-relevant faults (engineering guidance).
- Read snapshot and extended data before clearing; some ECUs refuse 0x14 when conditions are not met.

**Security:**

- The diagnostic path is a high-value attack surface. The 0x27 seed/key mechanism is weak by itself (section 5); 0x29 Authentication, TLS on DoIP, gateway firewalls and per-ECU key material are the main technical mitigations, embedded in a cybersecurity management system per ISO/SAE 21434 and UNECE R155.
- Restrict functional diagnostic requests at the gateway, validate routing activation, rate-limit failed SecurityAccess attempts and persist lockouts across reset (where the OEM security concept requires it).
- Protect software updates: authenticate the tester, verify firmware signatures in the bootloader, enforce rollback protection and keep a recovery path. Secure boot, secure flashing and debug-port locking are part of the same ISO/SAE 21434 risk treatment.
- Log diagnostic security events (failed unlocks, unexpected session changes, programming attempts) so that a vehicle security operations centre can detect attacks.

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| UDS request/response format, SID + 0x40 positive response, 0x7F negative response, subfunction suppress bit | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html), [Wikipedia: Unified Diagnostic Services](https://en.wikipedia.org/wiki/Unified_Diagnostic_Services) | accessed 2026-12-25 |
| Sessions 0x01/0x02/0x03/0x04 and default timing P2 = 50 ms, P2* = 5000 ms, S3Server = 5000 ms | [py-uds Time Parameters](https://uds.readthedocs.io/en/stable/pages/knowledge_base/time_parameters.html), [AutoST: Diagnostic session](https://auto-st.com/glossary/diagnostic-session), [Simvik: UDS sessions and timing](https://simvik.com/learn/uds-sessions-timing) | accessed 2026-12-25; actual values are those advertised by the ECU |
| Service semantics for 0x10, 0x11, 0x14, 0x19, 0x22, 0x27, 0x28, 0x2E, 0x2F, 0x31, 0x34-0x37, 0x3E, 0x85 | [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html), [Diadrom: UDS ISO 14229 explained](https://diadrom.com/insights/uds-iso-14229-explained/), [AUTOSAR CP SWS Dcm](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) | accessed 2026-12-25 |
| 0x19 report types 0x01-0x1A and 0x42; 0x0F-0x13 withdrawn in 2020; 0x14 groupOfDTC values and optional MemorySelection | [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html), [ISO 14229-1:2020 sample](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf) | accessed 2026-12-25 |
| SecurityAccess rules (odd requestSeed, even sendKey, zero seed when unlocked, NRC 0x35/0x36/0x37) and documented weaknesses of 0x27; 0x29 added in ISO 14229-1:2020 | [MK4-Wiki: Security Access 0x27](https://mk4-wiki.denkdose.de/artikel/can-bus/protokolle/uds/sid_27), [ACM: Formal Security Analysis of Vehicle Diagnostic Protocols](https://dl.acm.org/doi/fullHtml/10.1145/3600160.3600184), [Diadrom: UDS 0x29 authentication and ISO 21434](https://diadrom.com/insights/securing-the-diagnostic-channel) | accessed 2026-12-25 |
| ISO-TP SF/FF/CF/FC frames, 12-bit FF length up to 4095 bytes, sequence number wrap, STmin ranges, CAN FD extensions | [Linux Kernel: ISO 15765-2](https://docs.kernel.org/networking/iso15765-2.html), [Wikipedia: ISO 15765-2](https://en.wikipedia.org/wiki/ISO_15765-2), [Simvik: ISO-TP frames](https://simvik.com/learn/isotp-frames) | accessed 2026-12-25 |
| DoIP mandatory/optional features, UDP/TCP 13400, TLS 3496, logical addresses, routing activation code 0x10 and payload types | [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [AUTOSAR CP SWS Diagnostic over IP](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf), [python-doipclient](https://python-doipclient.readthedocs.io/en/latest/), [CANExplorer: DoIP](https://akj7.github.io/CANExplorer/user-guide/doip) | accessed 2026-12-25 |
| UDSonLIN routes UDS through a LIN commander node, uses NAD and frames 0x3C/0x3D; class I/II slaves use signal-based diagnostics stored by the commander, class III are independent diagnostic entities | [ISO 14229-7:2022](https://cdn.standards.iteh.ai/samples/81381/2ff0bb813f9747e5a9ad1c4847b50615/ISO-14229-7-2022.pdf), [py-uds: Diagnostics over LIN](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) | accessed 2026-12-25 |
| Body controllers store lamp open/short faults and no-communication faults for LIN slaves; scan tools run actuator tests on body outputs | [VW J519 Body Control Module faults](https://ocsaly.com/vw-j519-body-control-module), [Snap-on: Body Electrical Operation and Testing](https://snapon.com/EN/UK/Diagnostics/News-Centre/technical-focus/body-electrical-operation-and-testing) | accessed 2026-12-25; field-practice sources |
| ISO/SAE 21434 covers cybersecurity risk management across the vehicle lifecycle; UNECE R155 requires a CSMS | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155](https://unece.org/sites/default/files/2021-03/R155e.pdf) | accessed 2026-12-25 |

## References

1. [ISO 14229-1:2026 - Road vehicles - Unified diagnostic services (UDS) - Part 1: Application layer](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
2. [ISO 14229-1:2020 sample PDF - Application layer](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf) - accessed 2026-12-25.
3. [ISO 14229-7:2022 - UDS on local interconnect network (UDSonLIN)](https://www.iso.org/standard/81381.html) - accessed 2026-12-25.
4. [ISO 14229-7:2022 sample PDF](https://cdn.standards.iteh.ai/samples/81381/2ff0bb813f9747e5a9ad1c4847b50615/ISO-14229-7-2022.pdf) - accessed 2026-12-25.
5. [ISO 13400-2:2025 - Diagnostic communication over Internet Protocol (DoIP) - Part 2](https://www.iso.org/standard/13400-2) - accessed 2026-12-25.
6. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
7. [UNECE Regulation No. 155 - Cyber security and cyber security management system](https://unece.org/sites/default/files/2021-03/R155e.pdf) - accessed 2026-12-25.
8. [AUTOSAR CP R25-11 - Specification of Diagnostic Communication Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) - accessed 2026-12-25.
9. [AUTOSAR CP R25-11 - Specification of Diagnostic over IP](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) - accessed 2026-12-25.
10. [py-uds documentation - Diagnostic services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html) - accessed 2026-12-25.
11. [py-uds documentation - Data identifiers](https://uds.readthedocs.io/en/stable/pages/knowledge_base/did.html) - accessed 2026-12-25.
12. [py-uds documentation - Time parameters](https://uds.readthedocs.io/en/stable/pages/knowledge_base/time_parameters.html) - accessed 2026-12-25.
13. [py-uds documentation - Diagnostics over LIN](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) - accessed 2026-12-25.
14. [Linux Kernel documentation - ISO 15765-2 (ISO-TP)](https://docs.kernel.org/networking/iso15765-2.html) - accessed 2026-12-25.
15. [Wikipedia - ISO 15765-2](https://en.wikipedia.org/wiki/ISO_15765-2) - accessed 2026-12-25.
16. [Wikipedia - Unified Diagnostic Services](https://en.wikipedia.org/wiki/Unified_Diagnostic_Services) - accessed 2026-12-25.
17. [Vector - Flash Bootloader Technical Reference](https://cdn.vector.com/cms/content/products/Flash_Bootloader/Docs/Vector_Flash_Bootloader_Technical_Reference.pdf) - accessed 2026-12-25.
18. [Vector - Diagnostics with AUTOSAR and ODX (Part 1)](https://cdn.vector.com/cms/content/know-how/_technical-articles/diagnostics/Diagnostics_Autosar_ODX_Part1_HanserAutomotive_201110_PressArticle_EN.pdf) - accessed 2026-12-25.
19. [python-doipclient documentation](https://python-doipclient.readthedocs.io/en/latest/) - accessed 2026-12-25.
20. [Scapy DoIP layer documentation](https://scapy.readthedocs.io/en/latest/api/scapy.contrib.automotive.doip.html) - accessed 2026-12-25.
21. [Diadrom - UDS protocol (ISO 14229) explained](https://diadrom.com/insights/uds-iso-14229-explained/) - accessed 2026-12-25.
22. [Diadrom - UDS 0x29 authentication and ISO 21434: securing diagnostics](https://diadrom.com/insights/securing-the-diagnostic-channel) - accessed 2026-12-25.
23. [ACM - Formal Security Analysis of Vehicle Diagnostic Protocols](https://dl.acm.org/doi/fullHtml/10.1145/3600160.3600184) - accessed 2026-12-25.
24. [AutoST - SecurityAccess seed/key weaknesses and how to test them](https://auto-st.com/insights/security-access-seed-key-weaknesses) - accessed 2026-12-25.
25. [AutoST - CommunicationControl 0x28](https://auto-st.com/glossary/communication-control-0x28) - accessed 2026-12-25.
26. [AutoST - Diagnostic session 0x10](https://auto-st.com/glossary/diagnostic-session) - accessed 2026-12-25.
27. [AutoST - ECUReset 0x11](https://auto-st.com/glossary/ecu-reset-0x11) - accessed 2026-12-25.
28. [AutoST - DoIP](https://auto-st.com/glossary/doip) - accessed 2026-12-25.
29. [Simvik - UDS sessions and timing](https://simvik.com/learn/uds-sessions-timing) - accessed 2026-12-25.
30. [Simvik - UDS security, routines and reset](https://simvik.com/learn/uds-security-routines) - accessed 2026-12-25.
31. [Simvik - ISO-TP frames](https://simvik.com/learn/isotp-frames) - accessed 2026-12-25.
32. [DBC Utility - UDS DTCs explained: service 0x19 and the DTC status byte](https://dbcutility.com/blog/uds-dtc-0x19-status-byte/) - accessed 2026-12-25.
33. [DBC Utility - DoIP explained: UDS diagnostics over automotive Ethernet](https://dbcutility.com/blog/doip-explained-uds-over-ethernet) - accessed 2026-12-25.
34. [UDS Simulator - 0x34 RequestDownload](https://udssimulator.com/docs/sid_0x34) - accessed 2026-12-25.
35. [AUTOXIUM - DTC and status byte decoder user guide](https://autoxium.com/tools/diagnostic/dtc-decoder/guide) - accessed 2026-12-25.
36. [SAE J2012-DA - Digital Annex of Diagnostic Trouble Code Definitions and Failure Type Byte Definitions](https://www.sae.org/standards/j2012da_202607-digital-annex-diagnostic-trouble-code-definitions-failure-type-byte-definitions) - accessed 2026-12-25.
37. [Snap-on - Body Electrical Operation and Testing](https://snapon.com/EN/UK/Diagnostics/News-Centre/technical-focus/body-electrical-operation-and-testing) - accessed 2026-12-25.
38. [VW J519 Body Control Module: Faults, Testing and Coding](https://ocsaly.com/vw-j519-body-control-module) - accessed 2026-12-25.
39. [CANExplorer - DoIP](https://akj7.github.io/CANExplorer/user-guide/doip) - accessed 2026-12-25.
40. [MK4-Wiki - UDS SID Security Access (0x27), quoting ISO 14229-1](https://mk4-wiki.denkdose.de/artikel/can-bus/protokolle/uds/sid_27) - accessed 2026-12-25.
41. [AutoSifu - UDS diagnostics security: the 0x27 SecurityAccess problem](https://www.autosifu.com/insights/uds-security-0x27) - accessed 2026-12-25.
42. [AUTOSAR CP R26-11 - Specification of Diagnostic Communication Manager](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) - accessed 2026-12-25.
