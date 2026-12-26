# Network Signal and Service Catalogue

**Layer:** `book/03b-networks/`  
**Status:** Draft baseline, 2026-12-26  
**Scope:** Canonical cross-domain body, ADAS, and powertrain signals and SOME/IP services identified as `IF-NET-NNN`, with period, payload, sender, receivers, ASIL / E2E profile, and source links.

This catalogue gives the network-level interface view used by [gateway-routing-and-s2s.md](gateway-routing-and-s2s.md) (`GW-NNN` routing entries) and [network-timing-and-load-budget.md](network-timing-and-load-budget.md) (bus-load and latency calculations). The authoritative body signal definitions, including exact CAN identifiers, LIN frame identifiers, value ranges, and interface descriptions, are in [book/02-domains/body/06-interfaces/signal-catalogue.md](../02-domains/body/06-interfaces/signal-catalogue.md). `IF-NET-NNN` IDs are defined **only on this page** and never renumber existing interface IDs.

> **Illustrative disclaimer:** every `IF-NET-NNN` ID, period, payload size, service ID, instance ID, eventgroup ID, sender/receiver assignment, ASIL tag, and E2E profile mapping in this catalogue is an **illustrative** AutoEngResearch convention, not an OEM DBC/ARXML database. Body signal names in section 2 are copied verbatim from the canonical [body signal catalogue](../02-domains/body/06-interfaces/signal-catalogue.md) so that cross-references resolve to real repository records. Protocol facts carry inline citations with access dates.

## 1. ID Scheme and Source Legends

| Column | Meaning |
|---|---|
| `ID` | Network-level interface identifier `IF-NET-NNN`; stable, additive, defined on this page |
| `Period / trigger` | Cyclic transmission period or event-triggered condition *(illustrative)* |
| `Payload` | Payload size in bytes or encoded signal content *(illustrative)* |
| `Sender` / `Receivers` | Canonical `ECU-*` IDs or functional owner |
| `ASIL / E2E profile` | Allocated ASIL *(illustrative)* and AUTOSAR E2E profile from [AUTOSAR FO PRS E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; ASIL follows `REQ-BODY-SYS-021` and `REQ-BODY-SYS-024` |
| `Source` | Link to the canonical repository page that defines the underlying signal or interface |

Source links used in the tables:

- `[BSC](../02-domains/body/06-interfaces/signal-catalogue.md)` - canonical body signal catalogue.
- `[BCM IF](../../ecus/bcm/README.md)` - `ECU-BODY-BCM` interface table.
- `[ZCU IF](../../ecus/zone-controller/README.md)` - `ECU-ZONE-ZCU` interface table.
- `[ADAS IF](../../ecus/adas-domain-controller/README.md)` - `ECU-ADAS-DC` interface table.
- `[VCU IF](../../ecus/vehicle-control-unit/README.md)` - `ECU-PTW-VCU` interface table.

Transport standards cited here: CAN FD up to 64 bytes data field ([ISO 11898-1:2024](https://www.iso.org/standard/86384.html), accessed 2026-12-26), LIN single commander with up to 16 responders and up to 20 kbit/s ([ISO 17987-1:2025](https://www.iso.org/standard/85125.html), accessed 2026-12-26), and SOME/IP over UDP or TCP with a 16-byte header ([AUTOSAR FO PRS SOME/IP Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), accessed 2026-12-26).

## 2. Body-Domain Signals (`IF-NET-001` to `IF-NET-010`)

All signal names and frame identifiers below are taken from [BSC](../02-domains/body/06-interfaces/signal-catalogue.md). Gateways translate these into SOME/IP events and methods through `GW-001` to `GW-004` in [gateway-routing-and-s2s.md](gateway-routing-and-s2s.md).

| ID | Signal / service | Period / trigger *(illustrative)* | Payload *(illustrative)* | Sender | Receivers | ASIL / E2E profile *(illustrative)* | Source | Linked canonical IDs |
|---|---|---|---|---|---|---|---|---|
| `IF-NET-001` | `BCM_Light_LowBeamReq` | Event + 20 ms cyclic | 2-bit command + 4-bit counter + CRC, 8 bytes on CAN FD / LIN 8 bytes | `ECU-BODY-BCM` | `ECU-BODY-LIGHT`; zone gateway -> `BodyStateService` | QM; `E2E P11` on CAN FD, `LIN checksum` on LIN (200 ms timeout) | [BSC](../02-domains/body/06-interfaces/signal-catalogue.md) | `REQ-BODY-EXT-011`, `SCN-BODY-EXT-012`, `IF-BCM-LIGHT-001` |
| `IF-NET-002` | `LD_Light_LowBeamStatus` | 20 ms cyclic | 2-bit status + lamp fault bits, 8 bytes | `ECU-BODY-LIGHT` | `ECU-BODY-BCM`; zone gateway -> `BodyStateService.LampStatus` | QM; `E2E P11` on CAN FD, `LIN checksum` on LIN (200 ms timeout) | [BSC](../02-domains/body/06-interfaces/signal-catalogue.md) | `REQ-BODY-EXT-011`, `REQ-BODY-SYS-021` |
| `IF-NET-003` | `RLS_AmbientLightLevel` | 100 ms cyclic | 12-bit illuminance + validity, 8 bytes | Rain/light sensor (RLS) | `ECU-BODY-BCM`; zone gateway -> `BodyStateService.AmbientLight` | QM; `LIN checksum` (500 ms timeout) | [BSC](../02-domains/body/06-interfaces/signal-catalogue.md) | `REQ-BODY-EXT-011`, `SCN-BODY-EXT-012` |
| `IF-NET-004` | `BCM_Door_LockReq` | Event + 20 ms cyclic | 4-bit command + door mask + counter/CRC, 8 bytes | `ECU-BODY-BCM` | Door modules; zone gateway -> `BodyCommandService.LockCmd` | QM; `E2E P11` on CAN FD, `LIN checksum` on LIN (200 ms timeout) | [BSC](../02-domains/body/06-interfaces/signal-catalogue.md) | `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-017`, `IF-BCM-DOOR-001` |
| `IF-NET-005` | `DM_Door_LatchStatus` | 20 ms cyclic + event | 4-door latch bitmask + 4-bit counter + CRC, 8 bytes | Door module (`ECU-BODY-DDM`) | `ECU-BODY-BCM`; zone gateway -> `BodyStateService.DoorLatchStatus` | QM; `E2E P11` on CAN FD (200 ms timeout) | [BSC](../02-domains/body/06-interfaces/signal-catalogue.md) | `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` |
| `IF-NET-006` | `BCM_Window_GlobalCloseReq` | Event + 50 ms cyclic while active | 3-bit enum + door mask + counter/CRC, 8 bytes | `ECU-BODY-BCM` | Door modules, sunroof module; zone gateway -> `BodyCommandService.WindowCmd` | ASIL B *(illustrative)*; `E2E P5` (200 ms timeout) | [BSC](../02-domains/body/06-interfaces/signal-catalogue.md) | `REQ-BODY-WIN-002`, `REQ-BODY-WIN-003`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-027` |
| `IF-NET-007` | `DM_Window_AntiPinchEvent` | Event | 8-bit cause + counter/CRC, 8 bytes | Door module (`ECU-BODY-DDM`) | `ECU-BODY-BCM`; zone gateway -> `BodyStateService.AntiPinchEvent` | ASIL B *(illustrative)*; `E2E P5` (200 ms timeout) | [BSC](../02-domains/body/06-interfaces/signal-catalogue.md) | `REQ-BODY-WIN-002`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-027` |
| `IF-NET-008` | `HVACP_TempSetpointReq` | Event + 100 ms cyclic | 8-bit setpoint + mode bits, 8 bytes | HVAC panel | `ECU-BODY-BCM`; zone gateway -> `BodyCommandService.ClimateSetpoint` | QM; `LIN checksum` (500 ms timeout) | [BSC](../02-domains/body/06-interfaces/signal-catalogue.md) | `REQ-BODY-CLI-001`, `REQ-BODY-SYS-020` |
| `IF-NET-009` | `ZC_PowerSupplyStatus` | Event + 100 ms cyclic | 8-bit status bitmask + counter/CRC, 8 bytes | `ECU-ZONE-ZCU` | `ECU-BODY-BCM`, body ECUs; central gateway -> `VehicleStateService.PowerSupply` | QM; `E2E P11` (300 ms timeout) | [BSC](../02-domains/body/06-interfaces/signal-catalogue.md) | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-020`, `IF-BCM-PWR-002` |
| `IF-NET-010` | `BCM_Immobilizer_AuthStatus` | Event + 100 ms cyclic | 2-bit enum + 8-bit key ID + counter/CRC, 8 bytes | `ECU-BODY-BCM` | Zone gateway -> central gateway -> powertrain immobilizer | QM security-critical; `E2E P5` + authenticated challenge/response (300 ms timeout) | [BSC](../02-domains/body/06-interfaces/signal-catalogue.md) | `REQ-BODY-DOOR-032`, `REQ-BODY-SYS-017`, `REQ-BODY-SYS-021` |

## 3. ADAS-Domain Signals and Services (`IF-NET-011` to `IF-NET-016`)

Underlying interface IDs follow [ADAS IF](../../ecus/adas-domain-controller/README.md). Service names, payload lengths, and ASIL tags are *(illustrative)*; safety allocation must follow the vehicle-level HARA (`REQ-BODY-SYS-024`) and the ADAS item definition.

| ID | Signal / service | Period / trigger *(illustrative)* | Payload *(illustrative)* | Sender | Receivers | ASIL / E2E profile *(illustrative)* | Source | Linked canonical IDs |
|---|---|---|---|---|---|---|---|---|
| `IF-NET-011` | `ADAS_MotionRequest` (CAN FD) | 20 ms cyclic | 12-bit accel/decel request + 8-bit counter + CRC, 16 bytes | `ECU-ADAS-DC` safety island | `ECU-PTW-VCU`, chassis ESC via gateway | ASIL D *(illustrative)*; `E2E P5` on CAN FD, `E2E P4` when carried over SOME/IP (50 ms deadline) | [ADAS IF](../../ecus/adas-domain-controller/README.md) | `IF-ADAS-VIF-003`, `REQ-BODY-SYS-026`, `GW-006` |
| `IF-NET-012` | `ADASMotionService.LongitudinalReq` (SOME/IP event) | 20 ms cyclic | 24-byte serialized request + E2E P4 header | `ECU-ADAS-DC` | Gateway safety firewall -> chassis/VCU CAN FD | ASIL D *(illustrative)*; `E2E P4` (50 ms deadline) | [ADAS IF](../../ecus/adas-domain-controller/README.md) | `IF-ADAS-VIF-003`, `GW-006` |
| `IF-NET-013` | `IF-ADAS-PERCEPT-002` radar object set | 20 ms cyclic | CAN FD up to 64 bytes or SOME/IP 256-byte event | Corner/front radar ECUs | `ECU-ADAS-DC` | ASIL B *(illustrative)*; `E2E P5` on CAN FD, `E2E P4` on SOME/IP (150 ms timeout) | [ADAS IF](../../ecus/adas-domain-controller/README.md) | `IF-ADAS-PERCEPT-002`, `GW-007` |
| `IF-NET-014` | `IF-ADAS-PERCEPT-003` LiDAR point cloud | 10 to 20 Hz *(illustrative)* | 1200-byte UDP/SOME/IP payload over 1000BASE-T1 | LiDAR sensor | `ECU-ADAS-DC` | QM/ASIL B *(illustrative)*; `E2E P4` + gPTP capture timestamp (150 ms timeout) | [ADAS IF](../../ecus/adas-domain-controller/README.md) | `IF-ADAS-PERCEPT-003`, `GW-007` |
| `IF-NET-015` | `IF-ADAS-PERCEPT-004` ultrasonic range set | 20 to 50 ms *(illustrative)* | 32-byte CAN FD PDU or private LIN aggregate | Parking ECU / ultrasonic ECU | `ECU-ADAS-DC` | QM; `E2E P11` on CAN FD (150 ms timeout) | [ADAS IF](../../ecus/adas-domain-controller/README.md) | `IF-ADAS-PERCEPT-004` |
| `IF-NET-016` | `ADASHealthService.Status` (SOME/IP field notifier) | 100 ms cyclic + event | 64-byte serialized health and degradation state | `ECU-ADAS-DC` | Central gateway, HMI, diagnostics | QM; `E2E P4` (300 ms timeout) | [ADAS IF](../../ecus/adas-domain-controller/README.md) | `IF-ADAS-VIF-001`, `REQ-BODY-SYS-028` |

## 4. Powertrain-Domain Signals and Services (`IF-NET-017` to `IF-NET-022`)

Underlying interface IDs follow [VCU IF](../../ecus/vehicle-control-unit/README.md). Values are *(illustrative)* engineering allocations.

| ID | Signal / service | Period / trigger *(illustrative)* | Payload *(illustrative)* | Sender | Receivers | ASIL / E2E profile *(illustrative)* | Source | Linked canonical IDs |
|---|---|---|---|---|---|---|---|---|
| `IF-NET-017` | `IF-VCU-TORQUE-001` torque command / actual torque | 10 ms cyclic | 16-bit signed torque x 2 + counter/CRC, 16 bytes CAN FD | `ECU-PTW-VCU` / motor inverter | Inverter / `ECU-PTW-VCU`, ADAS safety monitor via gateway | ASIL D *(illustrative)*; `E2E P5` (50 ms timeout) | [VCU IF](../../ecus/vehicle-control-unit/README.md) | `IF-VCU-TORQUE-001`, `REQ-BODY-SYS-021` |
| `IF-NET-018` | `VehicleStateService.VehicleSpeed` (SOME/IP event) | 20 ms cyclic | 16-bit speed + 8-bit validity + counter/CRC, 32-byte event | `ECU-PTW-VCU` via central gateway | `ECU-ADAS-DC`, body feature owner, HMI | ASIL B *(illustrative)*; `E2E P5` + gPTP timestamp (100 ms timeout) | [VCU IF](../../ecus/vehicle-control-unit/README.md) | `GW-005`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-021` |
| `IF-NET-019` | `IF-VCU-ENERGY-001` BMS state and HV status | 50 ms cyclic + event | 16-bit HV voltage + SOC + contactor bits, 32 bytes CAN FD | Battery management system | `ECU-PTW-VCU`, zone gateway, HMI | ASIL C *(illustrative)*; `E2E P5` (150 ms timeout) | [VCU IF](../../ecus/vehicle-control-unit/README.md) | `IF-VCU-ENERGY-001`, `REQ-BODY-SYS-021` |
| `IF-NET-020` | `VehicleStateService.ReadyState` (SOME/IP field) | Event + 100 ms cyclic | 8-bit power/READY enum + counter/CRC, 32-byte event | `ECU-PTW-VCU` via central gateway | `ECU-BODY-BCM`, `ECU-ZONE-ZCU`, HMI | QM; `E2E P11` (300 ms timeout) | [VCU IF](../../ecus/vehicle-control-unit/README.md) | `REQ-BODY-SYS-001`, `IF-BCM-PWR-002` |
| `IF-NET-021` | `PowertrainStateService.DriveMode` (SOME/IP field getter/notifier) | Event on mode change | 64-byte serialized mode and limits | `ECU-PTW-VCU` | HMI, `ECU-ADAS-DC`, central gateway | QM; `E2E P4` (300 ms timeout) | [VCU IF](../../ecus/vehicle-control-unit/README.md) | `IF-VCU-GEAR-001`, `REQ-BODY-SYS-020` |
| `IF-NET-022` | `IF-VCU-THERMAL-001` thermal management request | 100 ms cyclic | 16-bit coolant temp + fan/pump request, 16 bytes CAN FD or LIN | `ECU-PTW-VCU` | Thermal actuators, front zone controller | QM; `E2E P11` on CAN FD, `LIN checksum` on LIN (500 ms timeout) | [VCU IF](../../ecus/vehicle-control-unit/README.md) | `IF-VCU-THERMAL-001`, `REQ-BODY-SYS-020` |

## 5. Cross-Domain SOME/IP Services (`IF-NET-023` to `IF-NET-028`)

Service IDs, instance IDs, and eventgroup IDs below are **illustrative**; SOME/IP method IDs are conventionally placed in `0x0000-0x7FFF` and event IDs at `0x8000` and above ([AUTOSAR FO PRS SOME/IP Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), accessed 2026-12-26). Service discovery uses Message ID `0xFFFF8100` and UDP port `30490` ([AUTOSAR FO PRS SOME/IP-SD R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf), accessed 2026-12-26).

| ID | Service / interface | Period / trigger *(illustrative)* | Payload *(illustrative)* | Sender (provider) | Receivers (clients) | ASIL / E2E profile *(illustrative)* | Source | Linked canonical IDs |
|---|---|---|---|---|---|---|---|---|
| `IF-NET-023` | `BodyStateService` (service `0x1234`, instance `0x0001`, events `0x8001-0x8008`) | 20 to 100 ms cyclic | 64-byte event payloads (door, lamp, climate, power state) | Zone gateway (`ECU-ZONE-ZCU`) | `ECU-ADAS-DC`, HMI, telematics | QM to ASIL B *(illustrative)*; `E2E P5` | [ZCU IF](../../ecus/zone-controller/README.md), [BSC](../02-domains/body/06-interfaces/signal-catalogue.md) | `GW-001`, `GW-003`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` |
| `IF-NET-024` | `BodyCommandService` (service `0x1235`, methods `0x0001-0x0004`) | Event on client request | 32-byte method request/response + authentication context | Feature owner / HMI | Zone gateway -> `ECU-BODY-BCM`, door modules | QM; `E2E P5` + client authentication | [BCM IF](../../ecus/bcm/README.md), [ZCU IF](../../ecus/zone-controller/README.md) | `GW-002`, `GW-004`, `REQ-BODY-SYS-017` |
| `IF-NET-025` | `VehicleStateService` (service `0x1240`, instance `0x0001`) | 20 to 100 ms cyclic | 64-byte serialized speed, READY, power supply, odometer | Central gateway | `ECU-ADAS-DC`, HMI, body feature owner | QM to ASIL B *(illustrative)*; `E2E P5` | [VCU IF](../../ecus/vehicle-control-unit/README.md), [ZCU IF](../../ecus/zone-controller/README.md) | `GW-005`, `IF-NET-018`, `IF-NET-020` |
| `IF-NET-026` | `TimeService` (service `0x1250`, field `0x0001`) | 100 ms cyclic | Synchronized time + StbM status, 32 bytes | Time master / central gateway | `ECU-ADAS-DC`, zone gateways, logging | QM; time-status flag, no CRC needed beyond Ethernet integrity | [ZCU IF](../../ecus/zone-controller/README.md) | `GW-010`, `REQ-BODY-SYS-020` |
| `IF-NET-027` | `NetworkManagementService` (UdpNm / partial network state) | 500 ms cyclic + event *(illustrative)* | 8-byte PNC bit vector + PNI/PNSR bits | Zone gateway / central gateway | Power manager, body ECUs | QM; NM protocol supervision | [ZCU IF](../../ecus/zone-controller/README.md) | `GW-009`, `REQ-BODY-SYS-004`, `REQ-BODY-SYS-023` |
| `IF-NET-028` | `DiagnosticRoutingService` (DoIP logical address routing) | Event on tester request | UDS payload over ISO 13400-2 and ISO-TP | Central gateway / diagnostic tester | Target ECUs on CAN FD, LIN, Ethernet | QM; UDS session and SecurityAccess / Authentication | [BCM IF](../../ecus/bcm/README.md), [ZCU IF](../../ecus/zone-controller/README.md) | `GW-008`, `REQ-BODY-SYS-012`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015` |

## 6. End-to-End Flow Across Domains

```mermaid
flowchart LR
    subgraph BODY["Body domain"]
        BCM["ECU-BODY-BCM - lighting door climate"]
        DDM["ECU-BODY-DDM - door and window"]
        LIGHT["ECU-BODY-LIGHT - lamps"]
        RLS["Rain and light sensor"]
    end
    subgraph PWT["Powertrain and chassis"]
        VCU["ECU-PTW-VCU - torque and HV"]
    end
    subgraph ADAS["ADAS domain"]
        ADCU["ECU-ADAS-DC - perception and motion"]
    end
    subgraph ZONE["Zonal gateway"]
        ZCU["ECU-ZONE-ZCU - SWC-ZC-GATEWAY"]
        S2S["Signal to SOME/IP translation"]
        E2E["E2E check and timeout monitor"]
    end
    subgraph BACKBONE["Ethernet backbone"]
        BSD["BodyStateService IF-NET-023"]
        VSD["VehicleStateService IF-NET-025"]
        CMD["BodyCommandService IF-NET-024"]
    end
    BCM --> ZCU
    DDM --> ZCU
    LIGHT --> ZCU
    RLS --> BCM
    VCU --> ZCU
    ZCU --> S2S
    S2S --> E2E
    E2E --> BSD
    E2E --> VSD
    BSD --> ADCU
    VSD --> ADCU
    ADCU --> CMD
    CMD --> ZCU
    ZCU --> BCM
    ZCU --> DDM
    ZCU --> LIGHT
```

**Profile allocation rule** *(assumption)*: E2E profiles follow the ASIL and payload size of the protected signal, not the physical bus alone. R25-11 recommends Profiles 11 and 22 for new projects and marks Profiles 1 and 2 as legacy ([AUTOSAR FO PRS E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26). Every ASIL A to D body signal requires CRC, sequence counter, and Data ID with per-reception evaluation and a defined fault reaction (`REQ-BODY-SYS-021`).

## 7. Traceability and Open Items

| Topic | Canonical trace | Verification |
|---|---|---|
| Body signal naming, frames, ranges, timeouts | [body signal catalogue](../02-domains/body/06-interfaces/signal-catalogue.md); `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` | HIL signal-timeout and E2E fault injection (`SCN-BODY-SYS-020`, `SCN-BODY-SYS-021`) |
| Diagnostic signal routing | [BSC](../02-domains/body/06-interfaces/signal-catalogue.md) section 11; `REQ-BODY-SYS-012` to `REQ-BODY-SYS-015` | DoIP-to-UDS conformance and P2/P2* measurement |
| ADAS and powertrain interface basis | [ADAS IF](../../ecus/adas-domain-controller/README.md), [VCU IF](../../ecus/vehicle-control-unit/README.md); `IF-ADAS-VIF-003`, `IF-VCU-TORQUE-001` | Gateway firewall and safety-monitor HIL tests |
| Bus load contribution of each periodic interface | [network-timing-and-load-budget.md](network-timing-and-load-budget.md); `GW-001` to `GW-010` | Bus-load calculation and measured trace comparison |

**Open items:** production DBC/ARXML signal databases, actual ASIL allocation per ADAS and powertrain item, and final SOME/IP service ID registry are OEM-specific and must replace the illustrative numbers here before series development.

## Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| CAN FD carries up to 64 bytes per data frame with a higher data-phase bit rate than the arbitration phase | [ISO 11898-1:2024](https://www.iso.org/standard/86384.html) | accessed 2026-12-26; normative ISO standard |
| LIN has one commander and up to 16 responders with up to 20 kbit/s bit rate | [ISO 17987-1:2025](https://www.iso.org/standard/85125.html) | accessed 2026-12-26; normative ISO standard |
| SOME/IP provides events, methods, fields, and serialization over UDP or TCP; event IDs are conventionally at 0x8000 and above | [AUTOSAR FO PRS SOME/IP Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) | accessed 2026-12-26; normative AUTOSAR specification |
| SOME/IP-SD uses UDP port 30490 and Message ID 0xFFFF8100 | [AUTOSAR FO PRS SOME/IP-SD R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) | accessed 2026-12-26; normative AUTOSAR specification |
| AUTOSAR E2E profiles provide CRC, counter, and Data ID; Profiles 11 and 22 are recommended for new projects and Profiles 1 and 2 are legacy | [AUTOSAR FO PRS E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) | accessed 2026-12-26; normative AUTOSAR specification |
| Safety-related communication requires protection against communication faults; E2E protects signals transported over non-safety-aware buses | [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) | accessed 2026-12-26; normative ISO standard |

## References

1. [Body Signal Catalogue - book/02-domains/body/06-interfaces/signal-catalogue.md](../02-domains/body/06-interfaces/signal-catalogue.md) - repository document, accessed 2026-12-26.
2. [ECU-BODY-BCM README - interface table](../../ecus/bcm/README.md) - repository document, accessed 2026-12-26.
3. [ECU-ZONE-ZCU README - interface table](../../ecus/zone-controller/README.md) - repository document, accessed 2026-12-26.
4. [ECU-ADAS-DC README - interface table](../../ecus/adas-domain-controller/README.md) - repository document, accessed 2026-12-26.
5. [ECU-PTW-VCU README - interface table](../../ecus/vehicle-control-unit/README.md) - repository document, accessed 2026-12-26.
6. [ISO 11898-1:2024 - CAN data link layer and physical coding sublayer](https://www.iso.org/standard/86384.html) - accessed 2026-12-26.
7. [ISO 17987-1:2025 - LIN general information and use case definition](https://www.iso.org/standard/85125.html) - accessed 2026-12-26.
8. [AUTOSAR FO PRS SOME/IP Protocol R25-11 (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) - accessed 2026-12-26.
9. [AUTOSAR FO PRS SOME/IP Service Discovery Protocol R25-11 (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) - accessed 2026-12-26.
10. [AUTOSAR FO PRS E2E Protocol R25-11 (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) - accessed 2026-12-26.
11. [ISO 26262-6:2018 - Road vehicles - Functional safety - Product development at the software level](https://www.iso.org/standard/68388.html) - accessed 2026-12-26.
