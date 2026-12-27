# ECU-CH-VDC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-vdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-vdc.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-CH-VDC` is the `SAFETY-ISLAND` ASIL-D *(illustrative pending OEM HARA)* vehicle dynamics coordinator. It fuses direct yaw rate, lateral and longitudinal acceleration, steering angle, four wheel speeds, rear-wheel steering angle and drive-torque feedback; computes the desired yaw rate, side-slip derivative and an actuator envelope; and arbitrates authority among braking (`ECU-CH-ESC` / `ECU-CH-EBCM`), steering (`ECU-CH-EPS`, `ECU-CH-RWS`, `ECU-CH-CAMB`) and propulsion (`ECU-PT-VCU`, `ECU-PT-MCU`, `ECU-PT-EAXLE`). It does not own the hydraulic modulator: it issues bounded set-points and limit requests over E2E-protected CAN FD, while the final pressure/steering/torque safety gates stay inside their respective ASIL-D islands. Regulatory identity derives from UN R13-H §2.25 (direct yaw rate, estimated side-slip, driver steering input, individual left/right wheel torque, propulsion-torque modification) and Annex 9 Part A ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), accessed 2026-12-26), UN R140 ([UNECE R140](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2017/R140e.pdf), accessed 2026-12-26) and FMVSS 126 S5.1.1–S5.1.3 ([eCFR 49 CFR 571.126](https://www.ecfr.gov/current/title-49/section-571.126), accessed 2026-12-26); EPS/RWS authority is bounded by UN R79 Annex 4 Auxiliary Steering Equipment ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26).

**Working concept in one paragraph.** After HSM secure boot and signed variant binding, `SWC-CH-VDC-E2E` validates periodic E2E/SecOC PDUs from sensors and actuators. `SWC-CH-VDC-FUSE` computes a plausibilised vehicle dynamic state and detects sensor divergence. `SWC-CH-VDC-COORD` derives desired yaw rate, side-slip derivative, stable-envelope margins and a coordinated brake/steer/drive allocation plan, including ISO 21448:2022 SOTIF confidence gating for ADAS-originated stability requests from `ECU-CH-CA`. `SWC-CH-VDC-ARB` applies a fixed priority ladder (driver service braking > wheel-slip ABS ceiling > yaw stability > propulsion/trim > comfort/ADAS optimisation), publishes `CH_VDC_YawTarget`, `CH_VDC_TorqueLimit`, `CH_VDC_RWS_Limit` and `CH_VDC_ARB_State`, and returns authority to the driver path on any lost heartbeat, arbitration deadlock or implausible sensor state; if instability persists it escalates to a minimum-risk brake/steer request toward `ECU-CH-CA` MRM and `ECU-CH-EBCM`.

### 1.1 Placement gate G1–G5 decision

| Gate | Criterion ([D2 domain §1.2](../domains/02-chassis-braking-dynamics.md)) | Assessment for `ECU-CH-VDC` | Placement consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI under 20 ms *(illustrative)*, fail-safe actuator loop | **PASS — binding.** Yaw/roll authority arbitration must not depend on zonal scheduling or Ethernet best-effort delivery | Retain `SAFETY-ISLAND` `AURIX TC4x` with lockstep core pair, independent watchdog and critical rail |
| `G2` | Regional high-count I/O, local power switching | Not primary; VDC has no direct solenoid or motor power stages | Actuator I/O stays local to `EBCM`, `EPS`, `RWS`; Ethernet used only for non-closed-loop diagnostics/ADAS supervision |
| `G3` | Cross-zone fusion, ADAS optimisation, OTA orchestration | **Triggered** for cross-domain state fusion and MRM supervision | `HPC-ADAS` / `ECU-CH-CA` may supply ODD and trajectory intent; VDC keeps final dynamic-envelope authority |
| `G4` | Safety redundancy / variant portability | **Triggered.** Dual independent channels to brake and steering islands; SecOC on ADAS channel | Independent CAN FD bus and E2E Data ID pairs per actuator channel; DFA required before `B(D)+B(D)` claim |
| `G5` | Certified legacy algorithm reuse | Conditional in `VAR-CVAN-001` / `VAR-PSUV-001` | VDC may co-package with `ECU-CH-EBCM` hardware while retaining its functional ID, safety goals and `Implements` traces |

```mermaid
flowchart TD
  START["Candidate function VDC yaw authority"] --> G1{"G1 ASIL D or FTTI under 20 ms"}
  G1 -->|"YES"| ISLAND["Retain SAFETY ISLAND ECU CH VDC"]
  G1 -->|"NO"| G2{"G2 regional high count I O"}
  G2 -->|"YES"| ZCU["Host in ZCU partition"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC ADAS advisory only"]
  ISLAND --> G4{"G4 redundancy and variant portability"}
  G4 -->|"YES"| IND["Add independent rail clock CAN FD and SecOC"]
  G4 -->|"NO"| DED["Dedicated single island ECU"]
  IND --> G5{"G5 certified algorithm reuse"}
  DED --> G5
  G5 -->|"YES"| MERGE["Co package with ECU CH EBCM keeping VDC traces"]
  G5 -->|"NO"| KEEP["Keep ECU CH VDC functional ID"]
```

### 1.2 Host, SoC class, stack, envelopes and variants

| Attribute | Value | Basis |
|---|---|---|
| Host | `SAFETY-ISLAND`, physically separate ECU on the chassis safety CAN FD segment, isolated from comfort ZCU scheduling | Master catalogue §3 `WEB-A20`; D2 `G1` |
| SoC class | `AURIX TC4x`-class 32-bit multicore lockstep safety MCU with HSM, MPU and hardware safety monitor *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R26-11/R24-11: OSEK/AUTOSAR OS, CAN FD COM, E2E Profile 4 (IMU/ADAS high-integrity PDUs) and Profile 5 (wheel/pedal/status PDUs), SecOC, Dem/Dcm/FiM/NvM/WdgM, Csm/HSM secure boot; non-closed-loop supervision via 100/1000BASE-T1 with MACsec/SOME/IP or DDS to `HPC-ADAS` | [AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR CP R26-11 E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26 |
| Safety target | ASIL-D Safety Goal `SG-CH-VDC-001` (prevent unintended yaw/roll destabilisation through wrong authority arbitration) and `SG-CH-VDC-002` (prevent loss of driver authority) *(OEM HARA pending)*; ASIL-D reference PMHF under 10 FIT (10^-8/h), SPFM >= 99 percent, LFM >= 90 percent | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [TI FIT/FMEDA summary](https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf), accessed 2026-12-26; D2 `REQ-CH-SAF-001` |
| FTTI / cycle | Safety FTTI 10–20 ms *(illustrative)*; 5 ms fusion/arbitration task *(illustrative)*; RWS combined actuator-plus-ESP safety action example 113 ms ([EP2999614A1 design example](https://patents.google.com/patent/EP2999614A1/en), accessed 2026-12-26) — per-goal FTTI required, not one blanket value (web-evidence G11) | `REQ-CH-PERF-003`, D2 §3/§5 |
| Power / thermal | 9–16 V full performance *(assumption)*, 6 V cold-crank hold-up *(illustrative)*, `PWR-LV-CRITICAL` feed, ISO 16750-2 / LV 124 qualification, UN R10 EMC; -40 to +125 C junction grade *(assumption)* | `REQ-CH-ENV-001..005`; [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26 |
| Compute / memory | 20–30 percent CPU at 5 ms *(illustrative)*; 2–4 MB Flash, 256–512 KB RAM, 64 KB NvM/DTC freeze frames *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001`: regen-to-friction torque limit coordination with `ECU-PT-VCU` and `ECU-CH-EBCM`; `VAR-PSUV-001`: direct ASIL-D ADAS stability/SOTIF gate with `ECU-CH-CA`; `VAR-CVAN-001`: commercial-vehicle yaw/roll-over stability envelope and optional co-packaging with `ECU-CH-EBCM` | D2 §6 `ECU-CH-VDC`; [UN R13 Rev.9](https://unece.org/sites/default/files/2024-03/R013r9e.pdf), accessed 2026-12-26 |

```mermaid
flowchart LR
  subgraph SENS["Sensors and upstream"]
    IMU["Direct yaw rate and lateral accel IMU"]
    SAS["Steering wheel angle sensor"]
    WSS["4 wheel speeds from ESC or EBCM"]
    RWS["Rear steering angle feedback"]
    CA["ECU CH CA ODD MRM and confidence"]
  end
  subgraph VDC["ECU CH VDC SAFETY ISLAND"]
    E2E["SWC CH VDC E2E"]
    FUSE["SWC CH VDC FUSE"]
    COORD["SWC CH VDC COORD"]
    ARB["SWC CH VDC ARB"]
  end
  subgraph ACT["Bounded actuator interfaces"]
    ESC["ECU CH ESC or EBCM pressure authority"]
    EPS["ECU CH EPS steer assist limit"]
    RWSC["ECU CH RWS rear angle limit"]
    VCU["ECU PT VCU torque limit"]
  end
  IMU -->|"CAN FD E2E P04"| E2E
  SAS -->|"CAN FD E2E P05"| E2E
  WSS -->|"CAN FD E2E P05"| E2E
  RWS -->|"CAN FD E2E P05"| E2E
  CA -->|"SecOC P04 periodic"| E2E
  E2E --> FUSE --> COORD --> ARB
  ARB -->|"CH_VDC_YawTarget and pressure request"| ESC
  ARB -->|"CH_VDC_SteerLimit"| EPS
  ARB -->|"CH_VDC_RWS_Limit"| RWSC
  ARB -->|"CH_VDC_TorqueLimit"| VCU
  ESC -->|"Achieved yaw and brake state"| E2E
  EPS -->|"Achieved steer torque"| E2E
  ARB -->|"Authority state and diagnostics"| E2E
```

---
