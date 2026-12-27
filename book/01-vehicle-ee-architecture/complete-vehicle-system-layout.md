# Complete Vehicle Architecture, System Layout, and Network Layout (172-ID SDV/Zonal)

**Date:** 2026-12-27  
**Scope:** End-to-end placement of all canonical 172 ECU/vECU/ZCU/HPC IDs across vehicle domains, zonal hosts, networks, software layers, diagnostics, memory, gateway, and fault/safety concepts.  
**Canonical sources:** [ecu-master-catalogue.md](../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [ecu-master-catalogue-addendum-2026.md](../01c-sdv-zonal-architecture/ecu-master-catalogue-addendum-2026.md), [sdv-architecture-overview.md](../01c-sdv-zonal-architecture/sdv-architecture-overview.md), [topology-catalogue.md](../03b-networks/topology-catalogue.md), [topology-addenda-2026.md](../03b-networks/topology-addenda-2026.md), [ECU_PACKAGE_VCYCLE_COVERAGE_AUDIT.md](../../docs/ECU_PACKAGE_VCYCLE_COVERAGE_AUDIT.md).

## 1. System layout (vehicle level)

```mermaid
flowchart TB
  subgraph VEH["Vehicle Program (172 canonical IDs)"]
    subgraph HPC["Central Compute"]
      HC[HPC-CENTRAL]
      HA[HPC-ADAS]
      HK[HPC-COCKPIT]
    end
    subgraph ZC["Zonal Controllers"]
      ZFL[ZCU-FL]
      ZFR[ZCU-FR]
      ZRL[ZCU-RL]
      ZRR[ZCU-RR]
    end
    subgraph D1["D1 Powertrain 20+2"]
      PT[ECU-PT-* ECU-D1-OBM ECU-PT-FCU]
    end
    subgraph D2["D2 Chassis 22+2"]
      CH[ECU-CH-* ECU-CH-HYDF ECU-CH-SBW]
    end
    subgraph D3["D3 ADAS 22+3"]
      AD[ECU-AD-* ECU-AD-DSSAD ECU-AD-ODD ECU-AD-GNSS]
    end
    subgraph D4["D4 Body 29+1"]
      BD[ECU-BD-* ECU-BD-AGS]
    end
    subgraph D5["D5 Infotainment 18+1"]
      IF[ECU-IF-* ECU-IF-UWB]
    end
    subgraph D6["D6 Energy 16+6"]
      EN[ECU-EN-* ECU-EN-MCS ECU-EN-V2G ECU-EN-WPTFOD ECU-EN-IMD ECU-EN-PYRO ECU-EN-48VDC]
    end
    subgraph D7["D7 Network/Zonal 14+3"]
      NW[ECU-NW-* ECU-ZC-REF ECU-NW-10T1S ECU-NW-CANXL ECU-NW-HCPM]
    end
    subgraph D8["D8 Safety/Cyber/Diag 12+1"]
      SY[ECU-SY-* ECU-D8-SOVD]
    end
  end
  HC --- ZFL
  HC --- ZFR
  HC --- ZRL
  HC --- ZRR
  HA --- HC
  HK --- HC
  ZFL --- PT
  ZFL --- CH
  ZFL --- AD
  ZFL --- BD
  ZFL --- EN
  ZFR --- PT
  ZFR --- CH
  ZFR --- BD
  ZRL --- CH
  ZRL --- BD
  ZRR --- BD
  ZRR --- EN
  HC --- NW
  HC --- SY
  HK --- IF
```

## 2. Network layout

```mermaid
flowchart LR
  BB["Ethernet TSN backbone (NET-TOPO-003/006/018/021/022/023)"]
  GW["Central/Zonal Gateway (ECU-NW-CGW, ECU-NW-BGW, ZCU-*)"]
  CAN["CAN FD / CAN XL (NET-TOPO-001/019)"]
  LIN["LIN 2.2A / ISO 17987 (NET-TOPO-002/029)"]
  T1S["10BASE-T1S PLCA (NET-TOPO-018)"]
  A2B["A2B daisy-chain (NET-TOPO-024)"]
  SER["GMSL/FPD-Link camera/serdes (NET-TOPO-025)"]
  WIFI["Wi-Fi/BT/5G/V2X (NET-TOPO-027/028)"]
  DIAG["DoIP/SOVD diagnostics (NET-TOPO-015/026)"]
  HPC["HPC-CENTRAL/ADAS/COCKPIT"]
  ZCU["ZCU-FL/FR/RL/RR"]
  EDGE["Edge ECUs / sensors / actuators"]

  HPC <--> BB
  ZCU <--> BB
  GW <--> BB
  GW <--> CAN
  GW <--> LIN
  GW <--> T1S
  GW <--> DIAG
  HPC <--> A2B
  HPC <--> SER
  HPC <--> WIFI
  ZCU <--> EDGE
  CAN <--> EDGE
  LIN <--> EDGE
```

| Network class | Use | Canonical owners / examples |
|---|---|---|
| TSN Ethernet backbone | HPC/ZCU/high-bandwidth domains, time sync, S2S | `HPC-*`, `ZCU-*`, `ECU-NW-CGW`, `ECU-NW-TSYNC`, `ECU-AD-*`, `ECU-IF-*` |
| CAN FD / CAN XL | real-time control, diagnostics fallback, zonal trunk | `ECU-PT-*`, `ECU-CH-*`, `ECU-BD-*`, `ECU-EN-*`, `ECU-NW-CANXL` |
| LIN / 10BASE-T1S | low-cost sensors/actuators, edge aggregation | `ECU-BD-*` sensors/actuators, `ECU-NW-10T1S` |
| A2B | audio/cabin microphone/amp chain | `ECU-IF-AUD`, `ECU-IF-AMP`, `ECU-IF-MIC` |
| SerDes (GMSL/FPD-Link) | camera/radar/display high-rate links | `ECU-AD-CAM-*`, `ECU-AD-RC`, `ECU-IF-DISP/HUD` |
| Wi-Fi/BT/5G/V2X/GNSS | connectivity, V2X, positioning, cloud/OTA | `ECU-IF-TEL/WIFI`, `ECU-AD-V2X/GNSS`, `ECU-SY-OTA/SOC` |
| DoIP/SOVD/UDS | diagnostics, service, secure access, OTA | `ECU-NW-DIAG`, `ECU-D8-SOVD`, `ECU-SY-DCM/DEM` |

## 3. Software/component layout per ECU (applies to all 172)

```mermaid
flowchart TB
  subgraph ECU["Canonical ECU/vECU/ZCU/HPC"]
    subgraph APP["Application SWCs"]
      F[Feature/control SWCs]
      D[Diagnostics SWC]
      M[Memory/NVM/config SWC]
      G[Gateway/routing SWC where applicable]
      S[Safety/security monitor SWC]
    end
    RTE[AUTOSAR RTE / service interface]
    BSW[BSW / platform services]
    COM[Com / SomeIp / DDS / LIN / CAN / ETH]
    SEC[SecOC / TLS / HSM / key]
    NVM[NvM / EDR / logs / calibration]
    DIAG[Dem / Dcm / SOVD facade]
    IO[IoHwAb / MCAL / drivers]
  end
  F --> RTE --> BSW
  D --> DIAG
  M --> NVM
  G --> COM
  S --> SEC
  BSW --> COM
  BSW --> SEC
  BSW --> NVM
  BSW --> DIAG
  BSW --> IO
```

Mandatory concept coverage per ECU package (see `ecus/lighting-driver/` example):
- Feature/control SWCs and interfaces.
- Diagnostics SWC (DTC/DEM/DCM/SOVD, snapshot/freeze-frame where applicable).
- Memory/config SWC (NvM blocks, calibration, variant coding, boot/reset survival).
- Gateway/routing concept when ECU is zonal/gateway/bridge (S2S, PDU routing, firewall, E2E).
- Fault handling and degraded mode (fail-safe/fail-operational/loss-comm/loss-power).
- Complete ECU state machine + per-SWC state machines.
- Sequence/flow/block diagrams for normal, fault, diagnostic, startup/shutdown/power-mode paths.

## 4. State-machine baseline (ECU-level)

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> INIT: power_on
  INIT --> SELFTEST: boot_ok
  SELFTEST --> NORMAL: tests_pass
  SELFTEST --> DEGRADED: non_critical_fault
  SELFTEST --> SAFE: critical_fault
  NORMAL --> DEGRADED: fault_detected
  DEGRADED --> NORMAL: fault_cleared_and_healed
  NORMAL --> DIAGNOSTIC: diag_session_active
  DEGRADED --> DIAGNOSTIC: diag_session_active
  DIAGNOSTIC --> NORMAL: session_exit_and_healthy
  DIAGNOSTIC --> DEGRADED: session_exit_and_fault_active
  NORMAL --> SLEEP: sleep_request_and_conditions_met
  DEGRADED --> SLEEP: sleep_request_and_safe
  SLEEP --> INIT: wakeup
  SAFE --> INIT: controlled_reset_or_recovery
  SAFE --> OFF: power_removed
```

Per-SWC state machines are defined in each SWC file/section (feature, diagnostic, memory, gateway, safety monitor as applicable).

## 5. Placement of all 172 IDs

| Domain | Count | Canonical IDs (summary) | Placement |
|---|---:|---|---|
| D1 Powertrain | 22 | `ECU-PT-*`, `ECU-D1-OBM`, `ECU-PT-FCU` | zonal edge + powertrain actuators/sensors; torque/thermal coordination via CAN FD/TSN |
| D2 Chassis | 24 | `ECU-CH-*`, `ECU-CH-HYDF`, `ECU-CH-SBW` | safety ASIL-D edge ECUs on CAN FD/TSN; brake/steer isolation |
| D3 ADAS/AD | 25 | `ECU-AD-*`, `ECU-AD-DSSAD`, `ECU-AD-ODD`, `ECU-AD-GNSS` | sensors at edge; fusion/planning on `HPC-ADAS`; safety monitor on safety island |
| D4 Body/Comfort | 30 | `ECU-BD-*`, `ECU-BD-AGS` | zonal edge + LIN/10BASE-T1S/CAN FD peripherals; comfort/body functions |
| D5 Infotainment/Connectivity | 19 | `ECU-IF-*`, `ECU-IF-UWB` | `HPC-COCKPIT` + connectivity/audio/display ECUs |
| D6 Energy/Charging/Thermal | 22 | `ECU-EN-*`, `ECU-EN-MCS`, `ECU-EN-V2G`, `ECU-EN-WPTFOD`, `ECU-EN-IMD`, `ECU-EN-PYRO`, `ECU-EN-48VDC` | BMS/OBC/DC-DC/thermal edge + energy services |
| D7 Network/Zonal | 17 | `ECU-NW-*`, `ZCU-*`, `HPC-*`, `ECU-ZC-REF`, `ECU-NW-10T1S/CANXL/HCPM` | backbone/gateway/time sync/zonal partitioning |
| D8 Safety/Cyber/Diagnostics | 13 | `ECU-SY-*`, `ECU-D8-SOVD` | cross-domain safety, cybersecurity, OTA, diagnostics, logging |

For per-ID host/gate/variant/SWC details see [COVERAGE_MANIFEST.md](../01d-domain-ecu-vmodel/ecus/COVERAGE_MANIFEST.md) and [ECU_PACKAGE_VCYCLE_COVERAGE_AUDIT.md](../../docs/ECU_PACKAGE_VCYCLE_COVERAGE_AUDIT.md).

## 6. Related vehicle-program concepts

Program gates, homologation, manufacturing/EOL/key provisioning, calibration/release, safety/cyber/SOTIF cases, service/field feedback, APQP/PPAP handoff: [VEHICLE_PROGRAM_CONCEPTS.md](../../docs/VEHICLE_PROGRAM_CONCEPTS.md). 

## 7. Gaps / next expansion

- Split 01d single-file dossiers into lighting-driver-style multi-file packages under `ecus/` for all remaining canonical IDs (deterministic generator available).
- Add per-ECU 14-file v-model spec packs where program needs feature-level certification evidence.
- Replace *(illustrative)* timing/ASIL/budget/calibration values with OEM-signed evidence per `CR-RULE-1`.