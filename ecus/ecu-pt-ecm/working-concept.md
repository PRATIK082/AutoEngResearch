# ECU-PT-ECM Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-ecm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-ecm.md).

## 1. ECU Working Concept, Placement Gates and Host Envelope

### 1.1 Working concept

`ECU-PT-ECM` is the `EDGE-LOCAL` authority for combustion torque on ICE, HEV and PHEV derivatives. It acquires crank/cam position, manifold absolute pressure (MAP), mass air flow (MAF), intake/exhaust temperatures, wide-band and switching oxygen sensors, knock and pedal/torque arbitration messages; estimates cylinder air charge and indicated torque; computes fuel injection duration/phase and ignition advance under knock, lambda and catalyst constraints; and supervises its own actuators and emission monitors. Torque authority is delegated from `ECU-PT-VCU` (or `ECU-PT-HCU` in hybrid topologies) over E2E-protected CAN FD; `ECU-PT-ECM` reports indicated/friction torque, air mass and readiness rather than unilaterally deciding vehicle drive torque. On loss of any safety-relevant sensor, actuator or communication path, `ECU-PT-ECM` transitions to a calibrated limp-home torque cap or fuel-cut safe state inside the FTTI and latches a Dem/UDS and OBD event.

Diagnostics are split across two protocol paths that coexist in one AUTOSAR CP Classic stack: legislated OBD per ISO 15031-5 / SAE J1979 (services `$01`, `$03`, `$04`, `$07`, `$0A`) and enhanced UDS per ISO 14229-1 (services `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`). AUTOSAR CP R24-11 explicitly requires protocol prioritisation so that emission-related ISO 15031-5 requests are processed before enhanced diagnostic requests, and Dem supports `FunctionalGroupIdentifier 0x33` (OBD) ([AUTOSAR CP R24-11 DCM](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [Dem](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), accessed 2026-12-26).

### 1.2 Placement gate decision (G1-G5)

| Gate | Criterion | Decision for `ECU-PT-ECM` | Consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with FTTI below 20 ms *(illustrative)* and direct combustion actuator consequence | **PASS — retain `EDGE-LOCAL`** | Crank-synchronous injection and ignition cannot tolerate zone or HPC scheduling jitter; independent supply, window watchdog and direct injector/coil drivers remain on the ECU |
| `G2` | Regional I/O with 50-300 ms tolerance *(illustrative)*, QM/ASIL-B | **DELEGATE, do not host** | Boost actuator (`ECU-PT-TC`), EGR (`ECU-PT-EGR`), aftertreatment (`ECU-PT-SCR`), exhaust flap (`ECU-PT-AEX`) and fuel pump (`ECU-PT-FUEL`) stay on ZCUs; `ECM` issues setpoints and degrades torque on heartbeat loss |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **OUT OF SCOPE for core control** | Thermal energy policy on `HPC-CENTRAL` (`ECU-PT-TMS`) may request derate; `ECM` enforces the final local combustion cap |
| `G4` | Shared / split logic across primary and supervisor | **PARTIAL** | `ECU-PT-VCU`/`ECU-PT-HCU` arbitrates driver torque; `ECU-PT-ECM` and an on-ECU independent safety supervisor split torque estimation and fuel-cut gating; no Ethernet in the crank-synchronous loop |
| `G5` | Certified algorithm / supplier IP requiring stable MCU and toolchain | **PASS — retain `EDGE-LOCAL` CP** | Air-path, injection and OBD monitor SWCs remain on a stable AUTOSAR CP / lockstep MCU toolchain; OTA A/B updates are bounded by UN R156 availability rules |

```mermaid
flowchart TD
  START["ECU-PT-ECM placement review"] --> G1{"G1: ASIL-D crank synchronous loop?"}
  G1 -->|"Yes"| EDGE["HOST: EDGE-LOCAL lockstep MCU"]
  G1 -->|"No"| G2{"G2: Regional actuator I/O?"}
  G2 -->|"Yes"| ZCU["DELEGATE to ZCU-FR or ZCU-RR with heartbeat"]
  G2 -->|"No"| G3{"G3: Vehicle wide optimisation?"}
  G3 -->|"Yes"| HPC["POLICY on HPC-CENTRAL with local fallback"]
  G3 -->|"No"| G5{"G5: Certified engine IP and stable toolchain?"}
  G5 -->|"Yes"| EDGE
  G5 -->|"No"| REVIEW["Reallocate only after HARA and timing re-analysis"]
  EDGE --> G4{"G4: Split torque authority?"}
  G4 -->|"Yes"| SPLIT["VCU or HCU arbitrates; ECM and EcmSafeSup_SW split enforcement"]
  G4 -->|"No"| SINGLE["Single ECU enforcement with watchdog only"]
  ZCU --> DEG["ECM torque derate on ZCU heartbeat loss"]
  SPLIT --> FINAL["G1 and G5 confirmed: EDGE-LOCAL CP with UDS and OBD"]
  SINGLE --> FINAL
```

Gate logic traces to `REQ-PT-CFG-004`, `SYS2-PT-005` and `REQ-ECM-CFG-001`..`005`.

### 1.3 Host, SoC class, stack and physical envelope

| Attribute | Baseline *(illustrative unless cited)* | Rationale / trace |
|---|---|---|
| Host | `EDGE-LOCAL`, engine-bay mounted, not virtualised | Catalogue §2; `G1`/`G5`; crank/coil cable lengths |
| SoC class | AURIX TC3x/TC4x-class dual-core lockstep MCU with HSM and GTIM (catalogue SoC class; *(illustrative selection)*) | Catalogue §2; ISO 26262-6:2018 §7 spatial isolation and shared-resource management |
| Stack | AUTOSAR CP R24-11: RTE/VFB, OS, WdgM, Dem, Dcm, FiM, NvM, COM, E2E Transformer/Lib, SecOC, MCAL (ADC, GTIM, PWM, PORT, SPI, CAN FD) | [CP R24-11 Release Overview](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf), accessed 2026-12-26; catalogue §2 |
| Safety target | ASIL-D *(illustrative)*; safety goal `HAZ-ECM-001` no unintended torque / no uncontrolled fuel or spark; FTTI 20 ms *(illustrative)* | Aligned to `SG-PT-001` in [D1 domain](../domains/01-powertrain-propulsion.md) §4.3; pending OEM HARA |
| Power supply | 12 V LV rail with cold-crank hold-up to 6 V *(illustrative)*; independent eFuse feed; load-dump and reverse-battery protection per ISO 16750 / LV 124 | `REQ-ECM-ENV-001`; `UC-PT-11` |
| Power / thermal | Typical 8-15 W steady, 25 W peak at high injector/coil duty *(illustrative)*; ambient -40 to +105 deg C with 125 deg C short soak *(illustrative)*; passive conduction-cooled aluminium housing | *(assumption)* pending supplier thermal model and under-hood soak measurement |
| Memory | 2-4 MB Flash, 256-512 KB RAM, 64-128 KB EEPROM/NvM emulation *(illustrative)*; calibration dataset separated from code for signed XCP/UDS calibration | *(assumption)*; NvM fault memory and OBD IUPR counters require non-volatile retention |
| Communication | PT-CAN FD 2-10 ms torque/status cycles *(illustrative)*; LIN 20-100 ms to zonal auxiliaries *(illustrative)*; ISO 15765-4 / CAN diagnostically addressed frames for OBD and UDS | Catalogue §2; `REQ-ECM-IF-001`..`006` |
| Actuator drivers | Direct high-side/low-side injector and ignition coil channels with current feedback, peak-and-hold or voltage-controlled injection, DESAT/overcurrent shutdown *(illustrative)* | `HWE-ECM-002`; `REQ-ECM-SAF-004` |

### 1.4 Variant applicability

| Variant | Applicability | Active SWC set / posture |
|---|---|---|
| `VAR-CEV-001` (Compact EV, BEV) | **Not fitted** | Pure BEV has no combustion engine; `ECU-PT-ECM` is omitted and OBD combustion monitors do not apply. Emission monitors in `ObdEmDiag_SW` must be compile-time disabled, not merely inactive, to avoid false readiness flags |
| `VAR-PSUV-001` (Premium SUV, dual-motor with hybrid option) | **Conditional** — fitted only for HEV/PHEV powertrain option | Full 4-SWC set; `EcmSafeSup_SW` arbitrates with `ECU-PT-HCU` and `ECU-PT-ISG`; torque request originates from `ECU-PT-VCU`/`HCU`; UN R154 OBD applies to the combustion variant |
| `VAR-CVAN-001` (Commercial van, ICE or mild hybrid) | **Primary** | Full 4-SWC set; UN R83/R154 OBD, IUPR and long idle / fleet durability dominant; `ObdEmDiag_SW` carries the complete monitor and IUPR set; torque cap most often entered via zonal auxiliary heartbeat loss |

```mermaid
flowchart LR
  DRV["Driver pedal and torque demand"] --> VCU["ECU-PT-VCU or ECU-PT-HCU"]
  VCU -->|"CAN FD E2E torque request"| ECM["ECU-PT-ECM EDGE-LOCAL"]
  SEN["Crank cam MAP MAF O2 knock ECT IAT sensors"] --> ECM
  ECM --> INJ["Injector high side drivers"]
  ECM --> COIL["Ignition coil drivers"]
  ECM -->|"CAN FD indicated torque and air mass"| VCU
  ECM -->|"CAN FD setpoints and heartbeat"| ZFR["ZCU-FR ECU-PT-TC and ECU-PT-EGR"]
  ECM -->|"CAN FD setpoints and heartbeat"| ZRR["ZCU-RR ECU-PT-SCR and ECU-PT-AEX"]
  ZFR -->|"Position and fault feedback"| ECM
  ZRR -->|"Dosing and fault feedback"| ECM
  SUP["EcmSafeSup_SW independent fuel cut gate"] --> INJ
  SUP --> COIL
  DIAG["UDS and SAE J1979 tester"] -->|"ISO 15765-4"| ECM
  PWR["12 V eFuse and crank hold up"] --> ECM
  WDG["Hardware window watchdog and PMIC"] --> SUP
```

Traces to `REQ-ECM-IF-001`..`006`, `HWE-ECM-001`..`003`, `UC-ECM-01`..`07`.

---
