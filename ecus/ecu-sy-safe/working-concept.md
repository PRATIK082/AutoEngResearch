# ECU-SY-SAFE Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-safe.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-safe.md).

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Canonical identity

| Attribute | Canonical value | Source / note |
|---|---|---|
| Canonical ID | `ECU-SY-SAFE` | [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), D8, `DERIVED` |
| Canonical name | Safety Supervisor / Watchdog & Fail-Safe ECU | Same |
| Host | `SAFETY-ISLAND` (independent local safety ECU) | Same |
| SoC class | AURIX TC4x class, ASIL-D lockstep MCU *(illustrative selection from catalogue)* | Same |
| Stack | CAN FD safety channel, direct safe-state I/O, AUTOSAR CP E2E / WdgM / Dem / Dcm | Catalogue + [D8 domain](../domains/08-safety-cyber-ota-diagnostics.md) |
| Safety | ASIL-D *(illustrative pending OEM HARA)* | Catalogue; ISO 26262-9 decomposition per Clause 5 |
| Placement | `EDGE` + `G1` and `G4` | [D8 domain](../domains/08-safety-cyber-ota-diagnostics.md), Section 7 |
| Governing baseline IDs | `DOM-SDV-003`, `DOM-SDV-004`, `SYS1-SDV-002`, `SYS2-SDV-003`, `SF-SDV-001`, `SF-SDV-002`, `SF-SDV-004`, `NFR-SDV-001`, `HWE-SDV-002`, `HWE-SDV-003`, `IF-SDV-001`, `IF-SDV-002`, `SWE2-SDV-001`, `SWE3-SDV-001`, `SWE4-SDV-001`, `SEC-NET-106`, `NET-TOPO-008` | [D8 domain](../domains/08-safety-cyber-ota-diagnostics.md), Section 1 |

### 1.2 Working concept

`ECU-SY-SAFE` is the independent ASIL-D safety plane of the SDV E/E architecture. It is physically and electrically separate from the central HPC, zonal controllers, update orchestration, diagnostic routing and intrusion-detection functions. Its single architectural purpose is to hold the vehicle in, or transition it to, a safe state when any supervised compute or communication element loses integrity, without depending on the switched Ethernet backbone, the hypervisor, or any OTA/diagnostic service.

**Power-on:** an independent supply branch powers the island before the central HPC starts. The bootloader verifies the island image through the local hardware trust anchor; `SWC-SY-FIDIAG` runs bounded power-on self-tests of lockstep compare, dual-inverted safety storage, windowed watchdog and hard-wired output drivers. Only after self-test passes does `SWC-SY-SAFEGATE` release the safe-state inhibit gate and begin accepting supervision frames. Any self-test failure leaves the gate asserted (fail-safe) and latches an evidence record to `ECU-SY-EDR` and `ECU-SY-DEM`.

**Nominal driving:** `SWC-SY-HBMON` receives E2E-protected heartbeats from `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL`, `HPC-ADAS` and safety-critical edge actuators (`ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-CH-BBW`, `ECU-PT-VCU`), together with hardware eFuse trip status, bus-guardian plausibility and program-flow checkpoints. Every reception is checked for length, CRC, sequence counter and DataID using AUTOSAR E2E Profile 4 semantics (Length 16 bit, Counter 16 bit, CRC32 polynomial `0xF4ACFB13`, DataID 32 bit, per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R19-03/FO/AUTOSAR_PRS_E2EProtocol.pdf), accessed 2026-12-26). A failed E2E check never triggers an actuator reaction by itself; it feeds the supervision debounce and safe-default substitution, consistent with the AUTOSAR statement that E2E detects faults and provides status but does not trigger reactions.

**Fault reaction:** on heartbeat timeout, E2E error storm, eFuse trip, program-flow checkpoint violation, lockstep mismatch or internal supply/clock fault, `SWC-SY-MRMARB` (arbitration function of `SWC-SY-SAFEGATE`) arbitrates the safety state using dual-inverted storage and asserts hard-wired safe-state outputs. The outputs request a minimum-risk manoeuvre (MRM) / safe stop through local ASIL-D channels: brake-hold or controlled deceleration via `ECU-CH-ESC` / `ECU-CH-BBW`, steering-centre inhibit via `ECU-CH-EPS`, and HV contactor opening / torque inhibit via `ECU-PT-VCU` and `ECU-PT-HV-JB`. A direct fail-safe telltale pattern is driven to the instrument cluster path when the compositor fails. The latch is sent to `ECU-SY-EDR` for tamper-evident pre-fault capture and to `ECU-SY-DEM` for DTC maturity. Recovery is deliberately not automatic from a latching ASIL-D fault: a reset or authorised workshop clear is required *(assumption)*.

**Update, diagnostic and security boundary:** under ISO 26262-9 Clause 7 (freedom from interference) and dependent failure analysis, `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-DCM`, `ECU-SY-DEM` and `ECU-SY-SEC` may only request a diagnostic lock, a zone quarantine or a supervisor decision. They cannot write the dual-inverted safety state, disable the windowed watchdog or assert an actuator output. Programming sessions preserve safety-relevant fault reporting; `0x85 02` DTC suspension never suppresses safety-plane events.

The vehicle-level safety context is ISO 26262:2018 functional safety (malfunctioning behaviour), complemented by ISO/SAE 21448:2022 SOTIF for hazards arising without a fault (functional insufficiencies such as a supervisor that is fault-free but releases safe-state inhibition in an ODD-exited automated-driving scenario). SOTIF DDT fallback to a minimal risk condition is a vehicle-level responsibility; `ECU-SY-SAFE` provides the independent execution channel for that fallback, not the situational-awareness algorithm.

### 1.3 Placement gate evaluation G1-G5

| Gate | Question (from [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md)) | Assessment for `ECU-SY-SAFE` | Decision |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms / fail-safe actuator loop? | Yes. Hard real-time supervision and safe-state gate must close locally without Ethernet dependency *(illustrative: gate assertion <= 20 ms)*. | **Governing — Edge / SAFETY-ISLAND** |
| `G2` | Regional I/O, LIN/CAN FD, high channel count, local power switching? | Partially: CAN FD supervision frames and eFuse/discrete I/O are terminated locally, but I/O aggregation belongs to `ZCU-*`, not this ECU. | Not governing |
| `G3` | Cross-zone fusion, optimisation, graphics, cloud/PKI, OTA campaign? | No. `ECU-SY-SAFE` deliberately performs no cross-zone optimisation or campaign orchestration; those run on `HPC-CENTRAL`. | Not governing (excluded by FFI) |
| `G4` | Safety redundancy or OEM variant portability required? | Yes. Independent supervisor/backup channel with separate KL30 branch, clock and CAN FD transceiver relative to `HPC-ADAS` and `ZCU-*`; mandatory in all variants. | **Governing — Shared supervisor role** |
| `G5` | Legacy supplier black-box certified ASIL algorithm? | No. The island is an OEM-integrated ASIL-D supervisor, not a certified black-box function; supplier front-end algorithms integrate via secured gateways. | Not governing |

**Result:** `G1 + G4`, `EDGE` / `SAFETY-ISLAND`, consistent with the D8 derivation table. Cross-zone substitution of an ASIL-D actuator loop through the TSN backbone is prohibited because that path is not independent of the fabric.

### 1.4 Host, SoC class, stack

| Layer | Implementation on `ECU-SY-SAFE` | Standard basis / note |
|---|---|---|
| Host / board | Dedicated `SAFETY-ISLAND` ECU with independent KL30 branch, local clock, separate CAN FD transceiver and direct safe-state drivers *(assumption)* | `HWE-SDV-002`, `HWE-SDV-003` |
| MCU | ASIL-D lockstep MCU, AURIX TC4x class *(illustrative from catalogue)*; lockstep compare + program-flow monitor + windowed watchdog | ISO 26262-6:2018 Clause 7.4.12 safety mechanisms, [accessed 2026-12-26](#references) |
| OS / BSW | AUTOSAR CP hard real-time OS, `WdgM` (Alive / Deadline / Logical supervision), `CanIf`/`CanDrv`, `IoHwAb`, `Dio`, `Dem`, `Dcm`, `E2E Library`, CRC library, `SecOC` where configured | [AUTOSAR CP WdgM](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf), [E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26 |
| Middleware / service side | No Adaptive Platform partition on the island; supervised AP hosts run `ara::phm` Platform Health Management + State Management and expose E2E-protected `ara::com` events/methods to the island | [AUTOSAR AP PHM](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf), [AP Platform Design](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf), accessed 2026-12-26 |
| Safety bus | Dedicated ASIL-D CAN FD safety channel with E2E Profile 4 and optional SecOC freshness/MAC *(assumption: SecOC enabled on safety channel per variant)* | `REQ-SY-IF-001`, `REQ-SY-SEC-002` |
| Physical safe-state I/O | Hard-wired dual-inverted enable lines to brake/steer/HV inhibit and fail-safe telltale; galvanically isolated high-side drivers with feedback ADC *(illustrative)* | `HWE-SDV-002` |

### 1.5 Power, thermal and environmental envelope

| Parameter | Envelope / target | Basis |
|---|---|---|
| Supply domain | Independent KL30 branch, redundant feed with OR-ing and undervoltage/overvoltage supervision; remains powered whenever HV or motion is possible | `REQ-SY-ENV-002` |
| Sleep / retained current | `<= 1 mA` *(illustrative, inherited from D8 domain)* | `REQ-SY-ENV-002` |
| Typical / peak power | `1.5 W` nominal, `<= 3.5 W` peak during output-driver assertion and self-test *(illustrative)* | *(illustrative)* |
| Ambient operating range | `-40 degC` to `+85 degC` (under-hood / cabin-adjacent island location *(assumption)*) | ISO 16750 / LV 124 class *(assumption)* |
| Junction temperature | `<= 125 degC` with thermal derate flag to VHM *(illustrative)* | *(illustrative)* |
| EMC / transients | UN R10 EMC; ISO 16750 / LV 124 load-dump, transient and temperature qualification; island stays operational during OTA programming and supply transients | `REQ-SY-ENV-001` |
| FTTI budget | Heartbeat period `20 ms`, three-miss window `<= 60 ms`, gate assertion `<= 20 ms`, total detection-to-safe-state `<= 80 ms` *(illustrative, all pending OEM HARA)* | `REQ-SY-PERF-001`, `NFR-SDV-001` |
| CPU / memory headroom | `<= 45 percent` CPU load, `<= 60 percent` RAM, `<= 70 percent` Flash at end-of-life *(illustrative)* | *(illustrative)* |

### 1.6 Variant applicability

| Variant | `ECU-SY-SAFE` deployment | Supervised channel set *(assumption)* | Notes |
|---|---|---|---|
| `VAR-CEV-001` (compact electric vehicle) | Mandatory, single island | 2 ZCU + `HPC-CENTRAL` + `ECU-CH-ESC` + `ECU-PT-VCU` | Reduced channel count, same ASIL-D gate and E2E Profile 4 |
| `VAR-PSUV-001` (premium SUV / SDV) | Mandatory, dual-channel island supervision of `HPC-ADAS` and `HPC-CENTRAL` | 4 ZCU + 2 HPC + redundant brake/steer/HV | Full G4 independence argument, SecOC on safety channel |
| `VAR-CVAN-001` (commercial van / fleet) | Mandatory, fleet-health emphasis | 2-4 ZCU + `HPC-CENTRAL` + HV inhibit | Uptime and fleet readout emphasis; safety gate identical across variants (`REQ-SY-CFG-001`) |

**Diagram 1 — Vehicle Context and Independent Safety Plane** (traces `DOM-SDV-003`, `SF-SDV-001`, `REQ-SY-SAFE-001`).

```mermaid
flowchart LR
  HPC["HPC-ADAS and HPC-CENTRAL supervised compute"] -->|"E2E P04 heartbeat"| SAFE["ECU-SY-SAFE independent safety island"]
  ZCU["ZCU-FL FR RL RR zone controllers"] -->|"E2E P04 heartbeat and eFuse"| SAFE
  EDGE["ASIL-D edge actuators ESC EPS BBW VCU"] -->|"E2E P04 status"| SAFE
  SAFE -->|"Dual-inverted hard-wired inhibit"| ACT["Safe-state actuators brake steer HV"]
  SAFE -->|"Telltale pattern"| HMI["Instrument cluster fail-safe telltale"]
  SAFE -->|"Latch and pre-fault trigger"| EDR["ECU-SY-EDR write-once evidence"]
  SAFE -->|"Dem event report"| DEM["ECU-SY-DEM DTC maturity"]
  OTA["ECU-SY-OTA and ECU-SY-UCM update plane"] -.->|"Veto request only no actuator path"| SAFE
  DCM["ECU-SY-DCM diagnostic plane"] -.->|"Read-only and auth-gated requests"| SAFE
  SEC["ECU-SY-SEC IDS plane"] -.->|"Quarantine request only"| SAFE
```

**Diagram 2 — Placement Gate Decision G1-G5** (traces `DOM-SDV-003`, `G1`-`G5`).

```mermaid
flowchart TD
  START["ASIL-D supervision and safe-state gate"] --> G1{"G1 hard real-time FTTI under 20 ms"}
  G1 -->|"Yes"| EDGE["Edge ECU SAFETY-ISLAND local actuators"]
  G1 -->|"No"| G2{"G2 regional I/O high channel count"}
  G2 -->|"Yes"| ZONE["ZCU of physical zone"]
  G2 -->|"No"| G3{"G3 cross-zone fusion or OTA or cloud"}
  G3 -->|"Yes"| HPC["HPC partition"]
  G3 -->|"No"| G4{"G4 safety redundancy or variant portability"}
  G4 -->|"Yes"| SHARED["Shared primary plus independent supervisor"]
  G4 -->|"No"| G5{"G5 certified supplier black-box ASIL"}
  G5 -->|"Yes"| DED["Dedicated supplier ECU via secured gateway"]
  G5 -->|"No"| QM["QM integration with hazard review"]
  EDGE --> G4B{"G4 independent power clock and bus required"}
  G4B -->|"Yes"| ISLAND["ECU-SY-SAFE G1 plus G4 final placement"]
  G4B -->|"No"| LOCAL["Local edge controller only"]
```

---
