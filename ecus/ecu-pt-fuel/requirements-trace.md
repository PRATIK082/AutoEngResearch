# ECU-PT-FUEL Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fuel.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fuel.md).

## 3. Mandatory Requirement Types (8 Groups, 28 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Every row traces to canonical D1 IDs in [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md).

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FUEL-FUN-001` | `SWE.1` | `ECU-PT-FUEL` shall execute the `ECU-PT-ECM` / `PCM` fuel pump speed or duty command via bounded 25 kHz PWM or three-phase commutation, with current limiting and measured-duty feedback | Actuator execution separated from homologated pressure-loop control | ASIL-B *(illustrative)* / P0 | `REQ-PT-FUN-005`; `ECU-PT-ECM`; `ECU-PT-FUEL` | `ITP-FUEL-001`, `UTP-FUEL-001` | `UC-FUEL-01`, `UC-FUEL-02` |
| `REQ-PT-FUEL-FUN-002` | `SWE.1` | `ECU-PT-FUEL` shall acquire tank fuel level and temperature, perform slosh filtering, and publish level and sender-plausibility status to `ZCU-RL`, `ECU-PT-ECM` / `PCM` and the cluster path | Range estimation and dry-run detection depend on plausible level | QM / ASIL-B *(illustrative)* / P1 | `REQ-PT-FUN-005` | `UTP-FUEL-002`, `ITP-FUEL-001` | `UC-FUEL-03` |
| `REQ-PT-FUEL-FUN-003` | `SWE.1` | `ECU-PT-FUEL` shall report local rail-pressure sensor and pump current/duty plausibility to `ECU-PT-ECM` / `PCM`, and shall not locally close the fuel-pressure regulator or command injectors | G-02/G-03: injector and OBD authority remain with homologated emissions ECU | ASIL-B *(illustrative)* / P0 | `G-02`; `G-03`; `ECU-PT-ECM` | `ITP-FUEL-002`, `STP-FUEL-002` | `UC-FUEL-02`, `UC-FUEL-05` |
| `REQ-PT-FUEL-FUN-004` | `SWE.1` | On dry-run, stall, overcurrent or over-temperature detection, `ECU-PT-FUEL` shall clamp or disable the pump and report the fault without latching an unrequested torque intervention | Zonal auxiliaries fail passive-safe without overriding propulsion safety | ASIL-B *(illustrative)* / P0 | `REQ-PT-FUN-005`; `UC-PT-13` | `UTP-FUEL-003`, `ITP-FUEL-002` | `UC-FUEL-03`, `UC-FUEL-04` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FUEL-PERF-001` | `SYS.2` | Pump command-to-duty response shall complete within 50 ms *(illustrative)* and command freshness timeout shall be 100 ms *(illustrative)* inside the 50–300 ms zonal auxiliary window | Bounds pressure-loop phase lag owned by ECM/PCM | ASIL-B *(illustrative)* / P0 | `REQ-PT-PERF-001` | `STP-FUEL-001`, `ITP-FUEL-001` | `UC-FUEL-02` |
| `REQ-PT-FUEL-PERF-002` | `HWE` / `SWE.3` | Overcurrent hardware trip shall occur within 20 ms *(illustrative)* independent of LIN/CAN FD scheduling; pump-off confirmation reported within 100 ms *(illustrative)* | Protects in-tank wiring and power stage from short-to-ground | ASIL-B *(illustrative)* / P0 | `REQ-PT-PERF-004` | `STP-FUEL-002`, `ITP-FUEL-002` | `UC-FUEL-04` |
| `REQ-PT-FUEL-PERF-003` | `SWE.2` | Diagnostic monitoring of pump circuit and rail-pressure sensor shall run at a 12.5 ms sample loop with 72-of-80 failure debounce *(sourced service-example diagnostic cadence)* | Demonstrates production OBD-relevant DTC debounce granularity | QM / P1 | `G-03` | `UTP-FUEL-003`, `ITP-FUEL-004` | `UC-FUEL-05` |
| `REQ-PT-FUEL-PERF-004` | `SYS.2` | On loss of ZCU-RL supply or command link, pump shall reach passive-safe state within 100 ms *(illustrative)* without fabricating pressure or level frames | Fail-silent zonal behaviour | ASIL-B *(illustrative)* / P0 | `G-03`; `UC-PT-11` | `STP-FUEL-001`, `ITP-FUEL-003` | `UC-FUEL-06` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FUEL-SAF-001` | `SYS.1` | Safety Goal `SG-PT-FUEL-01`: unintended fuel starvation or unintended continued pumping after crash/rollover shall be prevented by diagnosed pump cut and ECM-supervised fuel shutoff | Fuel cut and fuel leakage are safety-relevant E/E malfunction behaviour; release acted on by ECM/PCM | ASIL-B *(illustrative pending OEM HARA)* / P0 | `REQ-PT-SAF-008`; `ECU-PT-ECM` | `ATP-FUEL-002`, `HAZ-FUEL-001` | `UC-FUEL-03`, `UC-FUEL-04` |
| `REQ-PT-FUEL-SAF-002` | `SYS.2` | TSR `TSR-PT-FUEL-01`: crash and rollover fuel-cut signals from `ECU-CH-CRASH` / `ZCU-RL` shall hard-wire disable the pump power stage independent of LIN/CAN FD | Independent cut path for post-crash hazard mitigation | ASIL-B *(illustrative)* / P0 | `REQ-PT-SAF-006` | `STP-FUEL-002`, `ITP-FUEL-002` | `UC-FUEL-04` |
| `REQ-PT-FUEL-SAF-003` | `SWE.1` | SSR `SSR-PT-FUEL-01`: command E2E CRC/counter/timeout and sensor-range checks shall be evaluated before actuation; any invalid frame shall not increase pump duty | Prevents spoofed or corrupted over-pressure demand | ASIL-B *(illustrative)* / P0 | `REQ-PT-SAF-005` | `UTP-FUEL-001`, `ITP-FUEL-003` | `UC-FUEL-06` |
| `REQ-PT-FUEL-SAF-004` | `SWE.3` | On dry-run or pump stall, duty shall be clamped or disabled with a bounded retry count; no indefinite retry into a dry tank | Prevents pump overheating and vapour hazard | ASIL-B *(illustrative)* / P1 | `REQ-PT-SAF-008` | `UTP-FUEL-003` | `UC-FUEL-03` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156 / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FUEL-SEC-001` | `SYS.2` | ZCU-RL fuel partition shall perform authenticated secure boot and reject unsigned pump calibration or OTA images | UN R156 SUMS and ISO/SAE 21434 | SEC P0 | `REQ-PT-SEC-001`; [ecu-sy-ota.md](./ecu-sy-ota.md) | `STP-FUEL-004`, `ITP-FUEL-003` | `UC-FUEL-05` |
| `REQ-PT-FUEL-SEC-002` | `SWE.2` | CAN FD fuel command and status frames shall carry SecOC MAC and freshness where CAN FD is used; LIN command frames shall use rolling counter and checksum with timeout | Prevents spoofed pump speed commands and fabricated level/status [S-18] | SEC P0 | `REQ-PT-SEC-002`; [ecu-sy-sec.md](./ecu-sy-sec.md) | `ITP-FUEL-003` | `UC-FUEL-06` |
| `REQ-PT-FUEL-SEC-003` | `SWE.2` | Diagnostic write of pump calibration and dry-run thresholds shall require `0x27` SecurityAccess and be inhibited while engine is running | Protects emissions-relevant calibration integrity | SEC P0 | `REQ-PT-SEC-005`; `G-03` | `ITP-FUEL-004` | `UC-FUEL-05` |
| `REQ-PT-FUEL-SEC-004` | `SWE.2` | SecOC/E2E authentication failure counter above calibrated threshold *(illustrative)* shall cause fail-silent pump-off default and security DTC reported to `ECU-PT-ECM` / `PCM` | UN R155 containment without local torque intervention | SEC P1 | `REQ-PT-SEC-006` | `ITP-FUEL-003` | `UC-FUEL-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FUEL-DIA-001` | `SWE.1` | Fuel module shall support UDS `0x10`, `0x27` SecurityAccess, `0x22`, `0x2E`, `0x31`, `0x19`, `0x14` and `0x29` Authentication where OEM PKI is deployed, distinguishing `0x27` from `0x29` per [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), and route unencrypted OBD/MIL/IUPR data requests to `ECU-PT-ECM` / `PCM` | Workshop access; `G-03` OBD ownership | QM / P0 | `REQ-PT-DIA-001`; `G-03` | `ITP-FUEL-004` | `UC-FUEL-05` |
| `REQ-PT-FUEL-DIA-002` | `SWE.1` | Fuel module shall expose DID `0xF190` VIN, `0xF195` serial, `0xF42A` commanded pump duty, `0xF42B` measured pump current and `0xF42C` fuel level *(illustrative DID allocation)* | Field diagnosability of ERFS faults | QM / P1 | `REQ-PT-DIA-002` | `ITP-FUEL-004` | `UC-FUEL-05` |
| `REQ-PT-FUEL-DIA-003` | `SWE.1` | RID `0x0420` pump prime test and `0x0421` level-sender plausibility test shall run only with engine stopped and ignition ON *(illustrative RID allocation)* | Prevents workshop-induced pressurisation or stall | QM / P1 | `REQ-PT-DIA-003` | `ITP-FUEL-004` | `UC-FUEL-05` |
| `REQ-PT-FUEL-DIA-004` | `SYS.2` | Local DTCs `P0230`, `P0231`, `P0232`, `P023F`, `P018C`, `P018D`, `U0100`, `U0293` shall store freeze frame with pump duty, current, supply voltage and level; MIL and IUPR counters shall be owned by `ECU-PT-ECM` / `PCM` | Aligns local circuit diagnosis with legal OBD ownership [S-26][S-23][S-24] | QM / ASIL-B *(illustrative)* / P0 | `REQ-PT-DIA-005`; `G-03` | `ITP-FUEL-004`, `STP-FUEL-002` | `UC-FUEL-04`, `UC-FUEL-05` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FUEL-CFG-001` | `DOM` / `SYS.1` | Signed configuration shall select brushed PWM versus brushless three-phase pump, LIN versus CAN FD command link, 12 V or 24 V LV class and sender resistance curve | Variant-specific power stage and calibration | ASIL-B *(illustrative)* / P0 | `REQ-PT-CFG-001`; `VAR-ICE-PHEV`; `VAR-CVAN-001` | `ATP-FUEL-003`, `STP-FUEL-003` | `UC-FUEL-01` |
| `REQ-PT-FUEL-CFG-002` | `SYS.2` | Pump duty-to-pressure map and dry-run current floor shall be bound to signed ECM/PCM calibration; mismatch shall inhibit fuel pump enable | Avoids pressure-loop instability between ECM and zone host | ASIL-B *(illustrative)* / P0 | `REQ-PT-CFG-006`; `G-03` | `STP-FUEL-003`, `ITP-FUEL-002` | `UC-FUEL-02`, `UC-FUEL-03` |
| `REQ-PT-FUEL-CFG-003` | `SWE.2` | On pure BEV `VAR-CEV-001`, the fuel SWC set shall be disabled at configuration load and no fuel DTC or level signal shall be published | Catalogue superset contains ICE and BEV variants; must avoid phantom faults | QM / P0 | `REQ-PT-CFG-004` | `STP-FUEL-003` | `UC-FUEL-05` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FUEL-IF-001` | `SWE.2` | `FUEL_PumpDuty` shall carry commanded and measured pump duty in percent, pump current in A, level in percent and local fault word, little-endian, E2E Profile 11 (8-byte LIN/CAN classic) or Profile 4 (CAN FD) with CRC and live counter | Matches D1 interface contract and payload-dependent AUTOSAR profile selection [S-17] | ASIL-B *(illustrative)* / P0 | `REQ-PT-IF-006`; `ECU-PT-ECM` | `ITP-FUEL-001`, `UTP-FUEL-001` | `UC-FUEL-02` |
| `REQ-PT-FUEL-IF-002` | `HWE` / `SWE.2` | Brushed pump variants shall apply a 25 kHz PWM power stage with current sense and an optional duty-cycled FPM diagnostic line to `ECU-PT-ECM` / `PCM`; brushless variants shall use three-phase PWM with phase-current feedback | Production ERFS implementations use both topologies | ASIL-B *(illustrative)* / P0 | `REQ-PT-FUN-005` | `STP-FUEL-002`, `ITP-FUEL-002` | `UC-FUEL-01`, `UC-FUEL-04` |
| `REQ-PT-FUEL-IF-003` | `SYS.2` | Fuel-rail pressure sensor acquisition and OBD/MIL/IUPR data objects shall be exposed unencrypted to the homologated emissions ECU and standard OBD port | UN R154 §5.10, UN R83 §4.10 and UN R180 §7.8 | QM / ASIL-B *(illustrative)* / P0 | `G-03`; `REQ-PT-DIA-004` | `ITP-FUEL-004`, `ATP-FUEL-003` | `UC-FUEL-05` |
| `REQ-PT-FUEL-IF-004` | `HWE` | Crash/rollover fuel-cut input from `ECU-CH-CRASH` / `ZCU-RL` shall hard-wire disable pump power independent of bus messages | Independent hazard mitigation path | ASIL-B *(illustrative)* / P0 | `REQ-PT-SAF-006` | `STP-FUEL-002` | `UC-FUEL-04` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-FUEL-ENV-001` | `HWE` | Fuel module shall withstand UN R10 07 series immunity levels and ISO 7637-2 pulses -75 V / +37 V / +10 V on 12 V supply; no EMC-induced pump overspeed | 12 V load-dump and transient immunity in rear-zone harness | ASIL-B *(illustrative)* / P0 | `REQ-PT-ENV-002` | `STP-FUEL-005`, `ATP-FUEL-003` | `UC-FUEL-02` |
| `REQ-PT-FUEL-ENV-002` | `HWE` | Module shall meet LV 124 and ISO 16750-1:2023 / ISO 16750-2:2023 electrical and environmental loads for fuel-wetted in-tank installation | Splash, fuel vapour, temperature cycling and vibration | ASIL-B *(illustrative)* / P0 | `REQ-PT-ENV-003` | `STP-FUEL-005` | `UC-FUEL-03` |
| `REQ-PT-FUEL-ENV-003` | `HWE` | Pump stage shall survive `PWR-LV-CRITICAL` cold-crank dip without spurious overcurrent trip; standby current aligned with ~100 µA buck class *(sourced design-guide target)* [S-48] | Re-baselines catalog mA quiescent per `G-14` | ASIL-B *(illustrative)* / P1 | `REQ-PT-ENV-005`; `G-14` | `STP-FUEL-005` | `UC-FUEL-01`, `UC-FUEL-06` |
| `REQ-PT-FUEL-ENV-004` | `HWE` | Pump thermal model and fuel-temperature derate shall prevent dry-run overheating and stay within AEC-Q100 and fuel-vapour ambient envelope | Dry-run and vapour hazard containment | ASIL-B *(illustrative)* / P0 | `REQ-PT-ENV-004` | `STP-FUEL-005`, `ITP-FUEL-002` | `UC-FUEL-03` |

---
