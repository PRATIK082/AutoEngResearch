# ECU-PT-FUEL ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fuel.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fuel.md).

# ECU-PT-FUEL — Fuel Pump / Supply Module Controller Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-PT-FUEL` · **Canonical name:** Fuel Pump / Supply Module Controller · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook  
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `DERIVED` — `ZCU-RL` / `S32K3` / `LIN / PWM` / `ASIL-B` / `ZCU`  
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) · **Web evidence:** [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) (gaps `G-02`, `G-03`, `G-14`) · **Protocol:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · **Decomposition rules:** [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Diagram rules:** [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) (only `flowchart`, `sequenceDiagram`, `stateDiagram-v2`; quoted ASCII labels; no HTML breaks)  
**Date / evidence access:** 2026-12-26 · **V-Model gate status:** `**Status**: Approved` for `DOM`..`SWE.4` subject to OEM HARA/TARA, ERFS architecture and OBD ownership sign-off *(assumption)*  
**Companion dossiers:** [ecu-pt-ecm.md](./ecu-pt-ecm.md) (homologated emissions/OBD owner), [ecu-pt-hv-jb.md](./ecu-pt-hv-jb.md) (HV separation), [ecu-sy-ota.md](./ecu-sy-ota.md), [ecu-sy-sec.md](./ecu-sy-sec.md)

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-FUEL` is the in-tank or near-tank fuel pump and supply module controller for ICE, HEV and PHEV derivatives. It drives the low-pressure lift pump (brushed PWM or brushless three-phase), acquires fuel level and tank temperature, supervises pump current, dry-run and over-temperature, and reports fault status back to the homologated engine controller `ECU-PT-ECM` / `ECU-PT-PCM` over LIN or CAN FD with an independent duty-cycled monitor line on legacy PWM variants. The engine controller retains **fuel pressure closed-loop control**, **fuel injection authority** and **OBD/MIL/IUPR legal ownership**; `ECU-PT-FUEL` is an ASIL-B actuator and sensing module hosted on `ZCU-RL` with passive-safe defaults.

**Working concept in one paragraph.** After ignition-on and enable from `ECU-PT-ECM`/`PCM`, the fuel module validates LIN/CAN FD command freshness, supply voltage and pump current path before starting the pump at the commanded duty or speed. On modern electronic returnless fuel systems (ERFS) the engine controller closes the fuel-rail pressure loop using a rail pressure sensor, while the pump module executes the speed/duty demand and returns measured pump duty, current and diagnostic state. If the command link fails, the module applies a documented fail-operational/limp default *(illustrative: hold last valid duty or high-speed default while the engine controller detects the loss)*, never closes an injection or torque loop locally, and reports `U0100`/`U0293`. Dry-run, pump stall, overcurrent, short-to-ground, open circuit or over-temperature lead to pump shutdown or duty clamp, a fault report to the engine controller, and a driver tell-tale via `ZCU-RL` when fuel starvation creates a loss-of-drive risk. All OBD confirmation, MIL illumination and IUPR counters are executed by the homologated emissions ECU, not by the zone host.

### 1.1 Placement gate G1–G5 decision for `ECU-PT-FUEL`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-FUEL` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI or HV isolation consequence | **Not triggered.** Fuel supply has 50–300 ms *(illustrative)* actuator tolerance; no torque or injection loop is closed at the tank | Do not host injection, ignition or pressure-closed-loop control in the fuel module |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Triggered.** Pump PWM/inverter, level sender and tank thermistor are rear-zone I/O with passive-safe default | Host on `ZCU-RL` with `S32K3` and eFuse-protected supply; ZCU loss de-energises pump without removing regenerative or HV drive torque |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered** for range estimation and diagnostics routing | `HPC-CENTRAL` / body domain may consume level data; pump command authority stays with `ECU-PT-ECM` / `PCM` |
| `G4` | Shared / split logic with supervisor | **Triggered.** `ECU-PT-ECM` / `PCM` owns OBD, MIL, IUPR and rail-pressure loop; `ZCU-RL` hosts pump driver | Explicit ECM↔ZCU-RL contract with command timeout, passive-safe default and unencrypted OBD diagnostic ownership per `G-03` |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Partially triggered** for brushless pump three-phase commutation and tank-level calibration | Keep pump commutation on a stable CP R24-11 `S32K3` platform; level-sender characteristic and dry-run thresholds remain signed OEM calibration |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `ZCU-RL` rear-left zone controller, in-tank/near-tank pump power electronics | Baseline catalogue; CAN FD or LIN to `ECU-PT-ECM` / `PCM`, optional duty-cycled FPM monitor line on legacy PWM variants |
| SoC class | `S32K3` 32-bit automotive MCU + high-current PWM / three-phase bridge driver + HSM *(illustrative selection from catalogue)* | AEC-Q100 qualified power stage; current shunt and thermistor inputs; eFuse-protected 12 V supply |
| Stack | AUTOSAR Classic Platform R24-11 on ZCU-RL partition; LIN 2.2A / CAN FD with E2E Profile 11 (8-byte classic CAN) or Profile 4 (CAN FD), SecOC on secured PDUs, UDS on DoCAN/DoIP | Profile 4/11 payload-dependent selection per [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Pump electrical envelope *(sourced)* | 25 kHz PWM to brushed pump with up to 15 A maximum current on a documented ERFS implementation; brushed command duty mapped to twice pump duty, with a discrete off command above the calibrated duty range; brushless variants use three-phase PWM from a tank-zone inverter module | Reported production ERFS control range and FPM feedback duty codes vary by platform and are *(illustrative)* outside the cited service-manual example |
| Power / thermal envelope | 12 V nominal, 9–16 V functional range *(illustrative)*; pump load up to 15 A peak *(sourced service example)*; control electronics 2–5 W steady *(assumption)*; fuel-wetted ambient -40..+85 deg C *(illustrative)* | Standby aligned with ~100 µA buck class [S-48]; eFuse load-shed and cold-crank hold-up coordinated with D6 `ECU-EN-EFUSE` |
| Memory / CPU budget | ZCU-RL shared partition: 128–256 KB Flash, 32–64 KB RAM *(assumption)*; pump task <= 20 percent core load at 10 ms cycle *(assumption)* | Static allocation; MPU isolation from body/lighting SWCs in the same ZCU |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-FUEL` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-ICE-PHEV` (ICE / PHEV derivatives only) | Electronic returnless fuel system with brushed 25 kHz PWM lift pump, fuel-rail pressure sensor owned by ECM/PCM, analog level sender | All 4 SWCs active; FPM diagnostic duty feedback and `P0230`/`P0231`/`P0232`/`P023F`/`P018B` monitoring path |
| `VAR-CEV-001` (Compact EV) | **Not instantiated.** Pure BEV has no liquid-fuel supply module | No SWCs active; ID reserved for superset catalogue only |
| `VAR-CVAN-001` (Commercial van / fleet) | Brushless three-phase in-tank pump with tank-zone inverter, 24 V LV option *(illustrative)*, high-cycle endurance logging and enhanced dry-run protection | All 4 SWCs active; three-phase current-balance diagnostics and extended thermal derate table |

**Trace:** `REQ-PT-FUN-005`, `REQ-PT-IF-006`, `REQ-PT-ENV-002`, `UC-PT-04`, `UC-PT-13`; gaps `G-02`, `G-03`.

---

## 2. Use-Case Catalogue (`UC-FUEL-01..06`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-FUEL-01` Ignition-on prime and ERFS pressure support | `ECU-PT-ECM` / `PCM`, driver `IG_ON` | Key-on prime or crank enable | LIN/CAN FD command valid; 12 V supply within range; no blocking pump DTC | Pump runs at commanded duty/speed; rail pressure reaches ECM target | Pump off, `P0230` reported to ECM | `UC-PT-04`; `REQ-PT-FUEL-FUN-001` |
| `UC-FUEL-02` Closed-loop fuel-rail pressure actuation | `ECU-PT-ECM` / `PCM` | Rail pressure deviation | Rail pressure sensor and command E2E valid | `PumpPwm_SW` tracks ECM speed/duty demand within calibrated response | Fallback duty on link loss; ECM detects and sets `P0230`/`U0100` |
| `UC-FUEL-03` Dry-run and fuel-level starvation protection | Tank level sender, pump current sense | Low level or pump current below loaded floor | Level sender plausibility and supply valid | Duty clamped or pump stopped; diagnostic reported before sustained fuel starvation | Pump off; range warning and limp demand to ECM |
| `UC-FUEL-04` Pump overcurrent, short and open-circuit containment | Pump shunt, high-side driver | Current above limit or duty-vs-current divergence | High-side driver and ADC healthy | High-side latch off, fault code and FPM/diagnostic feedback | Fail-silent pump off; no reset until diagnosed service or authenticated clear |
| `UC-FUEL-05` Workshop diagnostics and OBD data access | Authorised tester, emissions authority | UDS `0x10 0x03`, `0x27`, `0x22`, `0x19` or unencrypted OBD request |Vehicle stationary, ignition ON | Level, pump duty, current and local fault evidence; OBD/MIL/IUPR served by ECM/PCM per `G-03` | Diagnostics reject writes while engine running; no local MIL ownership |
| `UC-FUEL-06` Zonal power loss or cyber command fault | `ECU-EN-EFUSE`, gateway, security monitor | ZCU-RL supply loss, eFuse shed or SecOC/E2E failure | eFuse and gateway contracts active | Passive-safe pump de-energisation; ECM receives no fabricated pressure or level data | Fail-silent pump off; ECM reports loss-of-fuel-pressure fault |

---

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

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Status gates follow the Spec Kit + v-model ID schema (`REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`) in [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md); local toolchain configuration is referenced only as plain code (`spec-kit-v-model` v0.7.2, `.specify/`, `.opencode/`, `Task.md`, `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`) and is never linked from published Markdown.

| Level | Artifact / ID | Requirement or design statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-FUEL-001` | Fuel supply shall deliver commanded low-pressure fuel flow for ICE/HEV/PHEV derivatives while keeping OBD, MIL, IUPR and injection authority in the homologated emissions ECU; UN R154, UN R83, UN R180 | `REQ-PT-FUEL-SAF-001`, `REQ-PT-FUEL-IF-003` | `ATP-FUEL-003` | Regulatory conformance and variant scope | **Status**: Approved |
| `SYS.1` | `SYS1-FUEL-001` | Safety Goal `SG-PT-FUEL-01`: no unintended fuel starvation and no continued pumping after crash or rollover; passive-safe on zonal loss | `REQ-PT-FUEL-SAF-001`, `REQ-PT-FUEL-PERF-004` | `ATP-FUEL-002` | HARA coverage, FTTI, safe state | **Status**: Approved |
| `SYS.1` | `SYS1-FUEL-002` | Vehicle-level fuel supply and ERFS pressure-support function shall execute ECM/PCM pump demand on zonal hardware while retaining homologated OBD/MIL/IUPR ownership | `REQ-PT-FUEL-FUN-001`, `REQ-PT-FUEL-FUN-003`, `REQ-PT-FUEL-CFG-001` | `ATP-FUEL-001` | Use-case and regulatory-ownership validation | **Status**: Approved |
| `HAZ` | `HAZ-FUEL-001` | Hazards: unintended loss of drive from fuel starvation, over-pressure or fuel leak from stuck pump duty, post-crash fuel spray, SOTIF starvation from incorrect level estimation | `REQ-PT-FUEL-SAF-001`, `REQ-PT-FUEL-SAF-002`, `REQ-PT-FUEL-SAF-004` | `ATP-FUEL-002` | HARA and ISO 21448:2022 intended-functionality analysis | **Status**: Approved |
| `SYS.2` | `SYS2-FUEL-001` | Allocate pump duty execution, level acquisition and passive-safe default to `ZCU-RL`; retain rail-pressure closed loop, injection and OBD in `ECU-PT-ECM` / `PCM` | `REQ-PT-FUEL-FUN-001`, `REQ-PT-FUEL-FUN-003`, `REQ-PT-FUEL-PERF-001` | `STP-FUEL-001` | Authority split, command timeout, FFI | **Status**: Approved |
| `SYS.2` | `SYS2-FUEL-002` | Allocate hardware overcurrent trip, crash hard-wire cut, FPM diagnostic feedback and rail-pressure sensor plausibility reporting | `REQ-PT-FUEL-PERF-002`, `REQ-PT-FUEL-SAF-002`, `REQ-PT-FUEL-IF-002` | `STP-FUEL-002` | Fault injection on pump circuit and crash line | **Status**: Approved |
| `SYS.2` | `SYS2-FUEL-003` | Bind signed variant dataset for pump topology, sender curve, LV class and command protocol at boot; disable SWC set on BEV variants | `REQ-PT-FUEL-CFG-001`..`003` | `STP-FUEL-003` | Variant matrix, config-signature and BEV inhibition tests | **Status**: Approved |
| `SYS.2` | `SYS2-FUEL-004` | Secure boot, SecOC/E2E on command frames, `0x27` SecurityAccess for calibration writes and fail-silent containment | `REQ-PT-FUEL-SEC-001`..`004` | `STP-FUEL-004` | TARA, SecOC freshness, unencrypted OBD routing | **Status**: Approved |
| `HWE` | `HWE-FUEL-001` | 25 kHz PWM or three-phase power stage with current shunt, high-side overcurrent latch, hard-wire crash-cut, level-sender input, eFuse-supplied 12 V/24 V rail and external watchdog | `REQ-PT-FUEL-IF-002`, `REQ-PT-FUEL-IF-004`, `REQ-PT-FUEL-ENV-001`..`004` | `STP-FUEL-005` | FMEDA, EMC, LV 124/ISO 16750, thermal and dry-run test | **Status**: Approved |
| `SWE.1` | `SWE1-FUEL-001` | Software safety requirements: E2E/rolling-counter checks before actuation, bounded duty slew, dry-run retry cap, Dem reporting and passive-safe default | `REQ-PT-FUEL-SAF-003`, `REQ-PT-FUEL-SAF-004`, `REQ-PT-FUEL-FUN-004` | `ITP-FUEL-001`, `UTP-FUEL-001` | SSR bidirectional trace, command fault injection | **Status**: Approved |
| `SWE.2` | `SWE2-FUEL-001` | Partition 4 SWCs on AUTOSAR CP R24-11: `PumpPwm_SW`, `PressReg_SW`, `LevelSender_SW`, `DryRunProt_SW`; RTE/VFB, E2E Transformer, SecOC, WdgM, Dem/DCM, FiM | `REQ-PT-FUEL-SAF-003`, `REQ-PT-FUEL-IF-001` | `ITP-FUEL-003` | MPU partition, CPU/WCET budget, WdgM supervision | **Status**: Approved |
| `SWE.3` | `SWE3-FUEL-001` | Module design: `PumpCmd_Run`, `PwmGen_Run`, `RailPlaus_Run`, `LevelFilt_Run`, `DryRun_Run`, `DiagServ_Run` with state machines and error codes | `REQ-PT-FUEL-PERF-002`, `REQ-PT-FUEL-DIA-003`, `REQ-PT-FUEL-FUN-004` | `UTP-FUEL-002`, `UTP-FUEL-003` | Control-flow, debounce, boundary values | **Status**: Approved |
| `SWE.4` | `SWE4-FUEL-001` | Code-level patterns: static allocation, bounded loops, MISRA C:2025 / CERT C, saturation of duty and current estimates, E2E return-code validation, Dem event reporting, no heap in ASIL-B partition | `REQ-PT-FUEL-SAF-003`, `REQ-PT-FUEL-SEC-003` | `UTP-FUEL-004` | Unit test MC/DC, static analysis, compiler warnings | **Status**: Approved |

**Bidirectional closure:** `ATP` verifies `DOM`/`SYS.1`/`HAZ` against emissions regulation and HARA/SOTIF; `STP` verifies `SYS.2`/`HWE` allocation, passive-safe defaults and electrical protection; `ITP` verifies `SWE.1`/`SWE.2` integration, E2E/SecOC, FPM feedback and UDS/OBD routing; `UTP` verifies `SWE.3`/`SWE.4` runnables and defensive code.

**Implements**: `REQ-PT-FUEL-FUN-001..004`, `REQ-PT-FUEL-PERF-001..004`, `REQ-PT-FUEL-SAF-001..004`, `REQ-PT-FUEL-SEC-001..003`, `REQ-PT-FUEL-DIA-001..004`, `REQ-PT-FUEL-CFG-001..003`, `REQ-PT-FUEL-IF-001..004`, `REQ-PT-FUEL-ENV-001..004` at their respective ASPICE 4.1 / ISO 26262 levels.

```mermaid
flowchart LR
    DOM["DOM FUEL 001"] --> SYS1["SYS1 FUEL 001"]
    SYS1 --> HAZ["HAZ FUEL 001"]
    HAZ --> SYS2["SYS2 FUEL 001 to 004"]
    SYS2 --> HWE["HWE FUEL 001"]
    SYS2 --> SWE1["SWE1 FUEL 001"]
    SWE1 --> SWE2["SWE2 FUEL 001"]
    SWE2 --> SWE3["SWE3 FUEL 001"]
    SWE3 --> SWE4["SWE4 FUEL 001"]
    ATP["ATP FUEL 001 to 003"] -. verifies .-> HAZ
    STP["STP FUEL 001 to 005"] -. verifies .-> HWE
    ITP["ITP FUEL 001 to 004"] -. verifies .-> SWE2
    UTP["UTP FUEL 001 to 004"] -. verifies .-> SWE4
```

---

## 5. ECU Context and Software Architecture

**Diagram 1 — Functional and block architecture.**

```mermaid
flowchart TD
    ECM["ECU PT ECM or PCM: rail pressure loop, injection, OBD and MIL"] -->|"LIN or CAN FD duty speed command with E2E"| ZCU["ZCU RL fuel partition"]
    ZCU --> PWM["Pump power stage 25 kHz PWM or 3 phase inverter"]
    PWM --> PUMP["In tank lift pump"]
    PUMP --> RAIL["Fuel feed and rail"]
    RAIL --> ENG["Combustion engine and high pressure pump"]
    FRP["Rail pressure sensor"] -->|"Analog or LIN to ECM"| ECM
    TANK["Level sender and tank thermistor"] --> ZCU
    SH["Pump current shunt and overcurrent latch"] --> ZCU
    ZCU -->|"Duty current level and fault status"| ECM
    CRASH["ECU CH CRASH hard wire cut"] -->|"Independent disable"| PWM
    EFUSE["ECU EN EFUSE 12 V supply"] --> ZCU
    ZCU --> CLUS["Cluster range display via ZCU RL body path"]
    TEST["Workshop tester UDS and OBD port"] --> ECM
    TEST -. "Local DID routing" .-> ZCU
```

**Diagram 2 — Power and signal redundancy topology.**

```mermaid
flowchart LR
    subgraph HOMOLOGATED["Homologated emissions ECU authority"]
      PLOOP["Rail pressure closed loop"] --> CMD["Pump speed command"]
      OBD["OBD MIL IUPR and unencrypted data"] --> PORT["Standard OBD port"]
    end
    subgraph ZONAL["ZCU RL ASIL B partition"]
      E2E["Command E2E and timeout gate"] --> PWM["PumpPwm_SW"]
      LEV["LevelSender_SW"] --> DRY["DryRunProt_SW"]
      PLAUS["PressReg_SW local plausibility"] --> DRY
      DRY --> PWM
    end
    subgraph HW["Independent hardware cut path"]
      OC["Hardware overcurrent latch"] --> DIS["Power stage disable"]
      CR["Crash rollover hard wire"] --> DIS
    end
    CMD --> E2E
    PWM --> DRV["25 kHz or 3 phase driver"]
    DRV --> MOT["Fuel pump motor"]
    MOT --> SH["Current shunt"]
    SH --> OC
    SH --> DRY
    DIS --> DRV
    PWM --> FPM["FPM diagnostic duty or CAN FD status"]
    FPM --> PLOOP
```

**Diagram 3 — Operating-mode state machine.**

```mermaid
stateDiagram-v2
  state "INACTIVE" as INACTIVE
  state "PRIME" as PRIME
  state "PRESSURE_SUPPORT" as PRESSURE_SUPPORT
  state "LIMP_DEFAULT" as LIMP_DEFAULT
  state "DRYRUN_CLAMP" as DRYRUN_CLAMP
  state "FAULT_OFF" as FAULT_OFF
  state "SERVICE" as SERVICE
  [*] --> INACTIVE
  INACTIVE --> PRIME: "IG ON and valid command"
  PRIME --> PRESSURE_SUPPORT: "Rail pressure reached and ECM confirms"
  PRESSURE_SUPPORT --> LIMP_DEFAULT: "Command timeout with last valid duty"
  PRESSURE_SUPPORT --> DRYRUN_CLAMP: "Low level or current floor violation"
  PRESSURE_SUPPORT --> FAULT_OFF: "Overcurrent short or crash cut"
  LIMP_DEFAULT --> PRESSURE_SUPPORT: "Valid command restored"
  LIMP_DEFAULT --> FAULT_OFF: "Link outage exceeds diagnosed bound"
  DRYRUN_CLAMP --> PRESSURE_SUPPORT: "Level and current plausibility restored"
  FAULT_OFF --> INACTIVE: "Fault diagnosed and ECM enables"
  INACTIVE --> SERVICE: "Engine stopped and UDS session"
  SERVICE --> INACTIVE: "Routines complete or reset"
```

**Software partitioning and interfaces (`SWE2-FUEL-001`).**

| SWC ID | Role | Partition | Principal ports / services | Scheduling *(illustrative)* |
|---|---|---|---|---|
| `SWC-PT-FUEL-PWM` | `PumpPwm_SW` | ASIL-B CP partition on ZCU-RL | `FUEL_PumpDuty_Cmd`, `FUEL_PumpDuty_Act`, `Pump_I_A`, `HW_Overcurrent`, `FPM_Status` | 10 ms runnable + hardware PWM |
| `SWC-PT-FUEL-PRES` | `PressReg_SW` | ASIL-B CP partition | `FRP_Sensor_V`, `FUEL_RailPlaus`, `ECM_PressReq_Echo` | 12.5 ms runnable |
| `SWC-PT-FUEL-LEVEL` | `LevelSender_SW` | QM/ASIL-B CP partition | `Level_Sender_Ohm`, `Tank_Temp_degC`, `FUEL_Level_Pct`, slosh filter state | 100 ms runnable |
| `SWC-PT-FUEL-DRY` | `DryRunProt_SW` | ASIL-B CP partition | `Pump_I_A`, `FUEL_Level_Pct`, `Crash_Cut_HW`, retry counter, Dem events | 12.5 ms runnable + crash interrupt |

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-PT-FUEL-PWM` — `PumpPwm_SW` (Pump Actuation and Command Gate)

**Role (ASIL-B *(illustrative)*):** Validates ECM/PCM pump command freshness, bounds duty slew and executes 25 kHz PWM or three-phase commutation with measured-duty and current feedback. Traces `REQ-PT-FUEL-FUN-001`, `REQ-PT-FUEL-SAF-003`, `REQ-PT-FUEL-IF-001`, `REQ-PT-FUEL-IF-002`.

**Diagram 4 — Block architecture.**

```mermaid
flowchart LR
    CMD["ECM duty or speed command"] --> E2E["E2E and rolling counter gate"]
    TIM["Command timeout timer"] --> E2E
    E2E --> SLEW["Duty slew rate limiter"]
    SLEW --> GEN["25 kHz PWM or 3 phase commutation"]
    CUR["Pump current shunt"] --> CURMON["Current limit and duty plausibility"]
    GEN --> STAGE["Power stage"]
    CURMON -->|"Overcurrent"| HW["Hardware overcurrent latch"]
    HW --> STAGE
    CURMON --> FPM["Measured duty and current feedback"]
    FPM --> ECM["ECM rail pressure loop"]
```

**Diagram 5 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["10 ms pump command tick"] --> VAL{"Command E2E and counter valid"}
    VAL -- "No" --> LIMP["Apply passive safe limp duty or pump off"]
    VAL -- "Yes" --> CRASH{"Crash cut or overcurrent latch clear"}
    CRASH -- "No" --> OFF["Disable power stage and report fault"]
    CRASH -- "Yes" --> SLEW["Slew limit duty toward command"]
    SLEW --> CUR{"Measured current within expected band"}
    CUR -- "No" --> OFF
    CUR -- "Yes" --> OUT["Apply PWM duty and publish FPM status"]
    LIMP --> TMO{"Link outage within calibrated limp window"}
    TMO -- "No" --> OFF
    TMO -- "Yes" --> OUT
```

**Diagram 6 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant ECM as "ECU PT ECM or PCM"
    participant PWM as "PumpPwm_SW"
    participant HW as "25 kHz or 3 phase power stage"
    participant PUMP as "Fuel pump and shunt"
    ECM->>PWM: "Pump duty or speed command with E2E"
    PWM->>PWM: "Validate counter timeout and duty slew"
    PWM->>HW: "Apply duty with current limit"
    HW->>PUMP: "PWM or three phase drive"
    PUMP-->>HW: "Motor current"
    HW-->>PWM: "Current and measured duty"
    PWM-->>ECM: "FPM status and FUEL_PumpDuty_Act"
    alt Overcurrent or timeout
      HW->>HW: "Hardware latch disables stage"
      PWM-->>ECM: "P0230 or U0100 fault report"
    end
```

**Diagram 7 — State view.**

```mermaid
stateDiagram-v2
  state "OFF" as OFF
  state "PRIMING" as PRIMING
  state "TRACKING" as TRACKING
  state "SLEW_LIMITED" as SLEW_LIMITED
  state "LIMP" as LIMP
  state "HW_TRIP" as HW_TRIP
  [*] --> OFF
  OFF --> PRIMING: "Valid command and no latch"
  PRIMING --> TRACKING: "ECM pressure feedback stable"
  TRACKING --> SLEW_LIMITED: "Duty step exceeds slew bound"
  SLEW_LIMITED --> TRACKING: "Duty within slew bound"
  TRACKING --> LIMP: "Command timeout"
  LIMP --> TRACKING: "Valid command restored"
  TRACKING --> HW_TRIP: "Overcurrent or crash cut"
  LIMP --> HW_TRIP: "Outage beyond limp window"
  HW_TRIP --> OFF: "Diagnosed reset"
```

**Inputs / outputs, scheduling and calibration (`MOD-FUEL-001`).**

| Item | Detail |
|---|---|
| Inputs | ECM/PCM duty or speed command (percent or rpm), E2E/rolling counter, `Crash_Cut_HW`, pump current shunt, signed pump topology |
| Outputs | `PWM_Duty`, three-phase commutation duty, `FUEL_PumpDuty_Act`, `FPM_Status`, Dem `P0230`/`P0231`/`P0232`/`P023F` |
| Scheduling | `TASK_FUEL_10MS` 10 ms *(illustrative)*; 25 kHz PWM generated in hardware; overcurrent latch <20 ms *(illustrative)* |
| Calibration *(illustrative)* | Duty-to-speed map, 25 kHz carrier [sourced service example], duty slew limit, current trip threshold up to 15 A pump class, limp timeout |
| Failure modes and DTC/UDS | Open pump, short-to-ground, short-to-battery, overcurrent, command timeout → pump off or bounded limp; `0x22` DID `0xF42A`/`0xF42B`, `0x31` RID `0x0420` with engine stopped |

### 6.2 `SWC-PT-FUEL-PRES` — `PressReg_SW` (Rail-Pressure Plausibility Echo)

**Role (ASIL-B *(illustrative)*):** Acquires or echoes rail-pressure sensor data and checks sensor range, stuck-in-range and duty-versus-pressure consistency on behalf of `ECU-PT-ECM` / `PCM`. This SWC **never closes the pressure regulator**; it provides local plausibility and monitoring evidence to the homologated emissions ECU. Traces `REQ-PT-FUEL-FUN-003`, `REQ-PT-FUEL-DIA-004`, `REQ-PT-FUEL-IF-003` (gap `G-03`).

**Diagram 8 — Block architecture.**

```mermaid
flowchart LR
    FRP["Fuel rail pressure sensor"] --> RANGE["Range and stuck in range check"]
    DUTY["Measured pump duty"] --> CORR["Duty versus pressure correlation"]
    RANGE --> CORR
    TEMP["Fuel temperature"] --> CORR
    CORR -->|"Plausible"| ECHO["Publish FUEL_RailPlaus to ECM"]
    CORR -->|"Bias or stuck detected"| DEM["Report P018B or P018C or P018D to ECM"]
    ECM["ECM OBD and MIL owner"] --> ECHO
    ECM --> DEM
```

**Diagram 9 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["12.5 ms rail plausibility tick"] --> VOLT{"Sensor voltage within valid band"}
    VOLT -- "No" --> STUCK{"Low or high short"}
    STUCK -- "Yes" --> DTC["Report P018C or P018D and freeze frame"]
    STUCK -- "No" --> FLAG["Flag sensor invalid to ECM"]
    VOLT -- "Yes" --> CHANGE{"Intrusive pressure response above minimum"}
    CHANGE -- "No" --> P018B["Report P018B stuck in range"]
    CHANGE -- "Yes" --> CORR{"Duty pressure correlation within envelope"}
    CORR -- "No" --> FLAG
    CORR -- "Yes" --> OK["Publish plausible rail status to ECM"]
    DTC --> ECMOWN["ECM owns MIL and IUPR decision"]
    P018B --> ECMOWN
    FLAG --> ECMOWN
```

**Diagram 10 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant FRP as "Rail pressure sensor"
    participant PRES as "PressReg_SW"
    participant PWM as "PumpPwm_SW"
    participant ECM as "ECU PT ECM or PCM"
    FRP->>PRES: "Pressure voltage"
    PWM-->>PRES: "Measured duty and current"
    PRES->>PRES: "Range stuck and duty pressure plausibility"
    PRES-->>ECM: "FUEL_RailPlaus and diagnostic event"
    ECM->>ECM: "Close rail pressure loop and decide MIL IUPR"
    alt Sensor bias detected
      PRES-->>ECM: "P018B and correlation deviation"
      ECM-->>PRES: "Request bounded safe pressure mode"
    end
```

**Diagram 11 — State view.**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "PLAUSIBLE" as PLAUSIBLE
  state "SENSOR_LOW" as SENSOR_LOW
  state "SENSOR_HIGH" as SENSOR_HIGH
  state "STUCK_RANGE" as STUCK_RANGE
  state "CORRELATION_FAULT" as CORRELATION_FAULT
  [*] --> INIT
  INIT --> PLAUSIBLE: "Sensor in range and correlation OK"
  INIT --> CORRELATION_FAULT: "Duty pressure mismatch at boot"
  PLAUSIBLE --> SENSOR_LOW: "Voltage below low threshold"
  PLAUSIBLE --> SENSOR_HIGH: "Voltage above high threshold"
  PLAUSIBLE --> STUCK_RANGE: "Intrusive response below floor"
  PLAUSIBLE --> CORRELATION_FAULT: "Bias signature detected"
  SENSOR_LOW --> PLAUSIBLE: "Wiring repaired and 40 ok cycles"
  SENSOR_HIGH --> PLAUSIBLE: "Wiring repaired and 40 ok cycles"
  STUCK_RANGE --> PLAUSIBLE: "Pressure follows command again"
  CORRELATION_FAULT --> PLAUSIBLE: "Correlation restored"
```

**Inputs / outputs, scheduling and calibration (`MOD-FUEL-002`).**

| Item | Detail |
|---|---|
| Inputs | `FRP_Sensor_V`, `Pump_I_A`, `FUEL_PumpDuty_Act`, fuel temperature, ECM intrusive-test request |
| Outputs | `FUEL_RailPlaus`, Dem `P018B`/`P018C`/`P018D`, correlation deviation metric |
| Scheduling | 12.5 ms monitoring loop *(sourced service-example cadence)* |
| Calibration *(illustrative)* | Sensor voltage low/high fault bounds (example 0.14 V / 4.86 V), 72-of-80 sample debounce, intrusive-test pressure delta floor (example <=30 kPa, 5–12 s duration), duty-to-pressure lookup |
| Failure modes and DTC/UDS | Sensor short low/high, stuck in range, positive/negative bias → local plausibility flag and DTC; MIL/IUPR/OBD data owned by `ECU-PT-ECM` / `PCM` via `0x19`/`0x22` |

### 6.3 `SWC-PT-FUEL-LEVEL` — `LevelSender_SW` (Fuel Level Acquisition and Slosh Filtering)

**Role (QM / ASIL-B *(illustrative)*):** Acquires tank level sender resistance or capacitor probe and tank temperature, applies slosh filtering and stuck-sender detection, and publishes level percentage for range estimation and dry-run protection. Traces `REQ-PT-FUEL-FUN-002`, `REQ-PT-FUEL-SAF-004`.

**Diagram 12 — Block architecture.**

```mermaid
flowchart LR
    SEND["Level sender resistance or capacitance"] --> COND["Signal conditioning and open short detection"]
    TEMP["Tank thermistor"] --> TCOMP["Temperature compensation"]
    COND --> TCOMP
    TCOMP --> FILT["Bounded slosh filter"]
    FILT --> MAP["Tank geometry lookup"]
    MAP --> PUB["FUEL_Level_Pct and sender plausibility"]
    PUB --> DRY["DryRunProt_SW"]
    PUB --> CLUS["Cluster range path"]
```

**Diagram 13 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["100 ms level acquisition tick"] --> OPEN{"Sender open or short detected"}
    OPEN -- "Yes" --> FS["Flag level invalid and hold last plausible value with age counter"]
    OPEN -- "No" --> RATE{"Level change rate within slosh bound"}
    RATE -- "No" --> FILT["Damp sample and increment slosh counter"]
    RATE -- "Yes" --> MAP["Map compensated resistance to percent"]
    FILT --> STUCK{"Sender stuck for calibrated distance"}
    MAP --> STUCK
    STUCK -- "Yes" --> FS
    STUCK -- "No" --> PUB["Publish level percent and plausibility"]
    FS --> DRY["DryRunProt_SW uses current based dry run instead of level"]
```

**Diagram 14 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant TANK as "Level sender and thermistor"
    participant LEV as "LevelSender_SW"
    participant DRY as "DryRunProt_SW"
    participant CLUS as "Cluster range display"
    TANK->>LEV: "Resistance and tank temperature"
    LEV->>LEV: "Open short check and slosh filter"
    LEV-->>CLUS: "FUEL_Level_Pct and plausibility"
    LEV-->>DRY: "Level percent and invalid flag"
    alt Sender open or stuck
      LEV-->>DRY: "Level invalid and age counter"
      DRY->>DRY: "Use pump current dry run criterion"
    end
```

**Diagram 15 — State view.**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "VALID" as VALID
  state "SLOSH_FILTERING" as SLOSH_FILTERING
  state "SENDER_INVALID" as SENDER_INVALID
  [*] --> INIT
  INIT --> VALID: "Sender within resistance band"
  INIT --> SENDER_INVALID: "Open or short at boot"
  VALID --> SLOSH_FILTERING: "Sample rate exceeds slosh bound"
  SLOSH_FILTERING --> VALID: "Level settles"
  VALID --> SENDER_INVALID: "Open short or stuck sender"
  SENDER_INVALID --> VALID: "Plausible level returns"
```

**Inputs / outputs, scheduling and calibration (`MOD-FUEL-003`).**

| Item | Detail |
|---|---|
| Inputs | Level sender resistance/capacitance, tank thermistor, vehicle standstill signal from ZCU-RL |
| Outputs | `FUEL_Level_Pct`, `Level_Valid`, `Sender_Fault`, tank temperature |
| Scheduling | 100 ms runnable *(illustrative)* |
| Calibration *(illustrative)* | Tank geometry curve, sender resistance band, slosh filter gain vs vehicle acceleration, stuck-sender distance threshold |
| Failure modes and DTC/UDS | Sender open/short/stuck → invalidate level, retain aged last valid value for display, switch dry-run detection to current signature; `0x22` DID `0xF42C`, `0x31` RID `0x0421` |

### 6.4 `SWC-PT-FUEL-DRY` — `DryRunProt_SW` (Dry-Run, Stall and Safe-State Supervision)

**Role (ASIL-B *(illustrative)*):** Detects dry-run, pump stall, current-ratio deviation and over-temperature, enforces bounded retry and coordinates crash hard-wire cut and diagnostic reporting. Traces `REQ-PT-FUEL-FUN-004`, `REQ-PT-FUEL-SAF-001`, `REQ-PT-FUEL-SAF-002`, `REQ-PT-FUEL-SAF-004`.

**Diagram 16 — Block architecture.**

```mermaid
flowchart LR
    CUR["Pump current and duty"] --> SIG["Feature extraction: current error ratio and duty error ratio"]
    LEV["Level percent and valid flag"] --> DRY["Dry run and stall detector"]
    SIG --> DRY
    THERM["Tank and driver temperature"] --> OVT["Thermal derate"]
    DRY --> RETRY["Bounded retry counter"]
    OVT --> RETRY
    CRASH["Crash hard wire cut"] --> LATCH["Safe state latch"]
    RETRY -->|"Limit exceeded"| LATCH
    LATCH --> PWM["PumpPwm_SW disable"]
    LATCH --> DEM["Dem P0230 and safe state report to ECM"]
```

**Diagram 17 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["12.5 ms dry run supervision tick"] --> CRASH{"Crash or rollover hard wire active"}
    CRASH -- "Yes" --> OFF["Latch pump off and report hazard cut"]
    CRASH -- "No" --> DRY{"Level low or current below dry floor"}
    DRY -- "Yes" --> RETRY{"Retry count below calibrated cap"}
    RETRY -- "Yes" --> CLAMP["Clamp duty and schedule bounded retry"]
    RETRY -- "No" --> OFF
    DRY -- "No" --> TEMP{"Driver or fuel temperature above derate"}
    TEMP -- "Yes" --> CLAMP
    TEMP -- "No" --> OK["Allow normal pump operation"]
    OFF --> ECM["Report fault and passive safe state to ECM"]
```

**Diagram 18 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant SIG as "Pump current and level signals"
    participant DRY as "DryRunProt_SW"
    participant PWM as "PumpPwm_SW"
    participant CRASH as "Crash hard wire line"
    participant ECM as "ECU PT ECM or PCM"
    SIG->>DRY: "Current ratio duty ratio level percent"
    DRY->>DRY: "Dry run stall and thermal classification"
    alt Dry run confirmed and retry cap reached
      DRY->>PWM: "Disable pump output"
      DRY-->>ECM: "Fuel starvation fault and freeze frame"
    else Crash signal asserted
      CRASH->>PWM: "Hardware power stage disable"
      DRY-->>ECM: "Crash fuel cut confirmation"
    else Normal
      DRY-->>PWM: "Allow duty within thermal cap"
    end
```

**Diagram 19 — State view.**

```mermaid
stateDiagram-v2
  state "ARMED" as ARMED
  state "MONITORING" as MONITORING
  state "DUTY_CLAMPED" as DUTY_CLAMPED
  state "RETRY_CAP" as RETRY_CAP
  state "PUMP_DISABLED" as PUMP_DISABLED
  [*] --> ARMED
  ARMED --> MONITORING: "Engine running and pump enabled"
  MONITORING --> DUTY_CLAMPED: "Over temperature or low level warning"
  DUTY_CLAMPED --> MONITORING: "Thermal and level recovered"
  MONITORING --> RETRY_CAP: "Dry run or stall detected"
  DUTY_CLAMPED --> RETRY_CAP: "Dry run persists"
  RETRY_CAP --> PUMP_DISABLED: "Retry cap exhausted or crash cut"
  PUMP_DISABLED --> ARMED: "Diagnosed reset with fuel available"
```

**Inputs / outputs, scheduling and calibration (`MOD-FUEL-004`).**

| Item | Detail |
|---|---|
| Inputs | Pump current, measured duty, level percent and validity, tank/driver temperature, crash hard-wire status |
| Outputs | `Pump_Disable_Req`, `Duty_Therm_Cap`, `DryRun_Fault`, Dem events, `SafeState_Report` to ECM |
| Scheduling | 12.5 ms runnable *(illustrative)*; crash cut hardware-backed |
| Calibration *(illustrative)* | Current error ratio and duty error ratio thresholds for brushless ERFS fault signatures, dry-run floor, retry cap, thermal derate start/trip |
| Failure modes and DTC/UDS | Dry run, stall, motor resistance increase, pressure sensor bias induced over-duty → clamp or disable and report to ECM; `0x19`/`0x22`, `0x27` SecurityAccess for calibration writes |

### 6.5 MISRA C:2025 / CERT C-oriented SWE.4 pattern (`UTP-FUEL-004`)

```c
#include <stdint.h>
#include "Dem.h"
#include "PumpPwm_SW.h"

#define FUEL_DUTY_MAX_PCT 100U
#define FUEL_LIMP_DUTY_PCT 50U

/* Bounded duty saturation and fail-safe timeout (SWE4-FUEL-001). */
uint8_t PumpPwm_ApplyCommand(const uint8_t cmd_duty_pct,
                             const uint8_t e2e_status,
                             const uint8_t hw_trip,
                             uint8_t *const out_duty_pct)
{
    uint8_t applied = 0U;
    if (out_duty_pct == NULL) {
        return 1U;
    }
    if (hw_trip != 0U) {
        applied = 0U;
        (void)Dem_SetEventStatus(DEM_E_FUEL_PUMP_CIRCUIT, DEM_EVENT_STATUS_FAILED);
    } else if (e2e_status != 0U) {
        applied = FUEL_LIMP_DUTY_PCT; /* Passive-safe limp; ECM detects link loss. */
    } else if (cmd_duty_pct > FUEL_DUTY_MAX_PCT) {
        applied = FUEL_DUTY_MAX_PCT; /* CERT C INT30-C style explicit bound. */
    } else {
        applied = cmd_duty_pct;
    }
    *out_duty_pct = applied;
    return (hw_trip != 0U) ? 1U : 0U;
}
```

*Static-analysis notes:* no dynamic allocation, explicit `NULL` check (CERT C EXP34-C), bounded range saturation, no integer wrap, static configuration constants, and `Dem_SetEventStatus` return deliberately ignored only on the non-safety reporting path with documented deviation *(assumption)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0230` | Fuel pump primary circuit or ERFS monitoring failure | `PumpPwm_SW`, `DryRunProt_SW` | Pump off or bounded limp; ECM owns MIL | `0x19`, `0x22` DID `0xF42A`, `0x14` |
| `P0231` | Fuel pump control circuit shorted low | `PumpPwm_SW` | Pump off | `0x19`, freeze frame |
| `P0232` | Fuel pump control circuit shorted high | `PumpPwm_SW` | Pump off | `0x19`, freeze frame |
| `P023F` | Fuel pump control circuit open | `PumpPwm_SW` | Pump off | `0x19`, freeze frame |
| `P018B` | Fuel rail pressure sensor performance stuck in range | `PressReg_SW` | Report to ECM; bounded safe pressure mode | `0x19`, `0x31` RID `0x0420` |
| `P018C` / `P018D` | Rail pressure sensor circuit low / high | `PressReg_SW` | Flag sensor invalid to ECM | `0x19`, `0x22` |
| `U0100` | Lost communication with `ECU-PT-ECM` / `PCM` | `PumpPwm_SW`, `DryRunProt_SW` | Bounded limp then passive-safe pump off | `0x19`, freeze frame |
| `U0293` | SecOC/E2E freshness or CRC failure | `PumpPwm_SW` | Fail-silent rejection; no duty increase | `0x19`, `0x27` SecurityAccess |
| `P1A40` | Dry-run retry cap or over-temperature shutdown *(illustrative)* | `DryRunProt_SW` | Pump disabled until diagnosed reset | `0x19`, `0x31` RID `0x0421` |
| `P1A41` | Calibration-write authentication or SecurityAccess failure *(illustrative)* | `PumpPwm_SW` | Reject write; retain signed calibration; no duty increase | `0x27` SecurityAccess vs `0x29` Authentication per [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **Gap `G-02` — FIC production integration and its consequence for `ECU-PT-FUEL`.** The web-evidence ledger records that series passenger-car ECM integrates injector/ignition pre-drivers, supplies and CAN FD in one unit, so a standalone `ECU-PT-FIC` ASIL-D injection ECU is a production contradiction [S-32][S-34][S-35]. This dossier honours `G-02` by explicitly excluding injection timing, ignition pre-driver and rail-pressure closed-loop authority from `ECU-PT-FUEL`: the fuel module is a zonal pump/level actuator supervised by the homologated `ECU-PT-ECM` / `PCM`, and the same integrated controller owns both low-pressure pump demand and high-pressure injection control. The `ECU-PT-FIC` dossier (owned separately) carries the full merge-vs-motorsport disposition.
2. **Gap `G-03` — OBD/MIL/IUPR ownership cannot be zonally offloaded.** UN R154 §5.10 and UN R83 §4.10 require OBD detection over vehicle life with unencrypted in-use-performance data available to authorities and independent operators, and UN R180 §7.8 adds time-resolved NOx/OBM data at the OBD port [S-23][S-24][S-25]. ZCU-RL may host the fuel pump driver and LIN/CAN FD actuator interface, but `ECU-PT-ECM` / `PCM` retains MIL logic, IUPR counters, intrusive test decision and standardised P0/P2/P3/U DTC wording per SAE J2012 and ISO 15031-6 [S-26][S-27]. `REQ-PT-FUEL-IF-003` makes this split explicit. UN R180 Annex 5 EEEDWS vehicle-user warnings and inducement ([Supplement 1 ECE/TRANS/WP.29/2026/157](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf)), including ADS-targeted warnings when an ADS feature is active, stay with `ECU-PT-ECM`/`PCM`; `ECU-PT-FUEL` supplies fuel-consumption/level evidence only.
3. **ERFS production control and diagnostics.** Published electronic returnless fuel system descriptions show a pump driver module receiving a duty or pressure request from the engine controller, applying a 25 kHz PWM signal to the pump (example maximum current 15 A), and returning a duty-cycled diagnostic signal on a fuel-pump-monitor line; brushed command duty maps to twice pump duty with a discrete off range, and loss of diagnostic signal or out-of-range duty sets P1233/P1235/P1237-style faults. Brushless ERFS fault-diagnosis literature shows the engine controller deriving commanded pump speed while a tank-zone module generates three-phase PWM, with current error ratio, PWM duty cycle error ratio and pressure-sensor bias signatures used to isolate motor resistance increase and sensor bias. This dossier uses those mechanisms without adopting any single platform's numeric threshold as normative; all calibration values remain *(illustrative)*.
4. **ISO 21448:2022 (SOTIF) applicability.** Fuel starvation from a plausible but incorrect level estimate, or excessive pump duty from a biased rail-pressure sensor without an E/E fault, is an intended-functionality hazard. `HAZ-FUEL-001` therefore pairs ISO 26262 safety goals with a SOTIF triggering-condition analysis of level slosh, sensor bias and duty-to-pressure model error; mitigation uses independent current-based dry-run detection and ECM-owned pressure supervision.
5. **Quiescent reality (`G-14`) and environmental scope.** Catalog D1 quiescent values of 2–5 mA are ~20–80× higher than sourced engine-management SBC standby of 60–140 µA and ~100 µA low-IQ buck class [S-48]; `REQ-PT-FUEL-ENV-003` re-baselines standby accordingly. UN R10 immunity contributes to the ISO 26262 external environment, while ISO 16750-1/-2 exclude EMC, so `REQ-PT-FUEL-ENV-001` and `REQ-PT-FUEL-ENV-002` are kept separate.
6. **Open calibration and verification ledger.** `Pump_Duty_Max_Pct`, `PWM_Carrier_kHz`, `Duty_Slew_Pct_per_ms`, `Overcurrent_Trip_A`, `DryRun_Current_Floor_A`, `Level_Slosh_Gain`, `Limp_Duty_Pct`, `Limp_Timeout_ms`, `FRP_Low_V`, `FRP_High_V`, `Intrusive_dP_kPa` and `Auth_Fail_Threshold` are OEM-, sender- and pump-supplier-specific *(illustrative)* and require signed calibration, ERFS HIL fault injection and UN R10/LV 124 evidence before production `**Status**: Approved` release.

---

## References

All sources accessed **2026-12-26**:

1. UN Regulation No. 154 [2026/1130], criteria emissions, WLTP and OBD — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202601130 (accessed 2026-12-26)
2. UN Regulation No. 83, OBD and IUPR data availability — https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf (accessed 2026-12-26)
3. UNECE, Proposal for a new UN Regulation No. 180 on OBM, EVP and in-vehicle environmental data — https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf (accessed 2026-12-26)
4. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
5. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
6. ISO 15031-6:2015, Diagnostic trouble code definitions — https://www.iso.org/standard/66369.html?browse=tc (accessed 2026-12-26)
7. ISO 21448:2022, Road vehicles — Safety of the intended functionality — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
8. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
9. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
10. UNECE, UN Regulation No. 10, 07 series amendment 4 — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
11. ISO 16750-1:2023 and ISO 16750-2:2023, Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
12. UNECE, UN R155 / UN R156 01 series, cybersecurity and software updates — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
13. Electronic Returnless Fuel System fuel pump driver module theory and FPM diagnostic duty codes — https://www.scannerdanner.com/media/kunena/attachments/417/fpdmtheory.pdf (accessed 2026-12-26)
14. ASE Advanced Engine Performance Specialist Test L1 Composite Vehicle Type 4 Reference Booklet, FPCM and fuel pressure sensor operation — https://www.laspositascollege.edu/auto/assets/asenatef/L1_CV4_2021_210112_142316.pdf (accessed 2026-12-26)
15. Fault Diagnosis and Isolation for Brushless Electronic Returnless Fuel Systems, PHM Society Conference — https://papers.phmsociety.org/index.php/phmconf/article/download/1122/918 (accessed 2026-12-26)
16. Service information, fuel system control module diagnostics and P018B/P0231/P0232/P023F criteria — https://service-info.gm.com/gsi/mode6/pdf/2013/13OBDG02A%20FSCM%20Diagnostics.pdf (accessed 2026-12-26)
17. Pulse-width modulated fuel pump systems and P0230 diagnostic criteria — https://www.underhoodservice.com/subaru-pulse-width-modulated-fuel-pumps/ (accessed 2026-12-26)
18. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
19. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
20. AUTOSAR FO R24-11, Safety Requirements for Classic and Adaptive Platform — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf (accessed 2026-12-26)
21. Analog Devices, Improve Your Automotive ECU Design with a Low-IQ Buck Converter — https://www.analog.com/media/en/reference-design-documentation/design-notes/ds54-improve-your-automotive-ecu-design-with-a-low-iq-buck-converter.pdf (accessed 2026-12-26)
22. VDA QMC, Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)

