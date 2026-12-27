# ECU-PT-TMS Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tms.md).

## 5. ECU Context, Architecture and Authority Matrix

### 5.1 Context boundary and single-arbitrator topology (G-04 deduplication)

```mermaid
flowchart TD
    BMS["ECU PT BMS local ASIL D cell limit owner"] -->|"CAN FD E2E temp and power limits"| TMS["ECU PT TMS HPC CENTRAL single policy arbitrator"]
    MCU["ECU PT MCU local thermal trip"] -->|"CAN FD E2E coolant temp"| TMS
    ECM["ECU PT ECM engine cooling owner"] -->|"CAN FD E2E coolant temp"| TMS
    HPC["HPC CENTRAL energy and route policy"] -->|"SOME/IP MACsec advisory"| TMS
    TMS -->|"SOME/IP PT.TmsSetpoints advisory"| TSUP["ECU EN TSUP D6 executor no second arbitrator"]
    TSUP --> COOLP["ECU EN COOLP local pump and valve loop"]
    TSUP --> BTHERM["ECU EN BTHERM local battery loop"]
    TSUP --> HEAT["ECU EN HEAT heat pump"]
    TMS -->|"CAN FD E2E TmsPolicyStatus mirror"| VCU["ECU PT VCU advisory input only"]
    TMS -->|"CAN FD E2E TmsPolicyStatus mirror"| BMS
    BMS -->|"Local ASIL D derate and UN R100 warning"| PACK["HV battery pack"]
    MCU -->|"Local thermal shutdown independent of HPC"| AX["Traction motor and inverter"]
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR AP R24-11 Adaptive Applications"]
        S1["SWC PT TMS ARB ASIL B"]
        S2["SWC PT TMS MODEL QM B"]
        S3["SWC PT TMS POLICY GW ASIL B"]
        S4["SWC PT TMS SAFE ASIL B"]
    end
    subgraph MID["ara com and Signal to Service Translation"]
        SOME["SOME/IP and SOME/IP SD with E2E"]
        S2S["Signal to Service Translation"]
    end
    subgraph CP["CAN FD Gateway CP Adapter"]
        E2E["E2E P4 and SecOC"]
        CAN["COM and PduR"]
    end
    subgraph PLAT["HPC Platform"]
        PART["Partition FFI and CPU budget"]
        HSM["HSM and MACsec keys"]
        DEM["Dem and DCM DoIP"]
    end
    S1 --> SOME --> S2S --> CAN
    S3 --> E2E --> CAN
    S4 --> PART
    HSM --> SOME
    S4 --> DEM
```

### 5.2 Operating-mode state machine

```mermaid
stateDiagram-v2
    [*] --> BOOT
    BOOT --> ARBITRATE : secure_boot_and_authority_matrix_ok
    BOOT --> LOCAL_FALLBACK_ADVERTISE : boot_or_signature_fail
    ARBITRATE --> BATTERY_FIRST : battery_demand_present
    ARBITRATE --> POWERTRAIN_MODE : inverter_or_engine_demand_present
    ARBITRATE --> COMFORT_MODE : only_cabin_demand_present
    BATTERY_FIRST --> ARBITRATE : demand_cleared
    POWERTRAIN_MODE --> ARBITRATE : demand_cleared
    COMFORT_MODE --> ARBITRATE : battery_demand_preempts
    ARBITRATE --> LOCAL_FALLBACK_ADVERTISE : policy_timeout_or_macsec_fail
    BATTERY_FIRST --> LOCAL_FALLBACK_ADVERTISE : arbitrator_conflict
    POWERTRAIN_MODE --> LOCAL_FALLBACK_ADVERTISE : validity_mismatch
    LOCAL_FALLBACK_ADVERTISE --> ARBITRATE : freshness_and_auth_restored
    LOCAL_FALLBACK_ADVERTISE --> [*]
```

### 5.3 Single-arbitrator authority matrix (G-04 resolution)

| Function | `ECU-PT-TMS` (`HPC-CENTRAL`) | D6 local owner | Local ASIL-D/B safety owner | Fallback on HPC timeout |
|---|---|---|---|---|
| Battery coolant target and pump/fan setpoint | Ranked policy advisory (`PT.TmsSetpoints`) | `ECU-EN-BTHERM`, `ECU-EN-COOLP` close local loop | `ECU-PT-BMS` cell-limit derate and UN R100 warning | D6 local safe cooling demand; `BMS` local derate |
| Inverter and eAxle cooling | Coolant-path advisory | `ECU-EN-CTHERM`, `ECU-EN-COOLP` | `ECU-PT-MCU` local thermal shutdown / ASC | Local pump/fan minimum safe duty; `MCU` protection unchanged |
| Engine cooling and fan | Coolant-path advisory | `ECU-EN-COOLP`, `ECU-EN-TSUP` executor | `ECU-PT-ECM` fan/thermostat and torque derate | `ECM` local cooling map |
| Heat pump / cabin HVAC | Comfort priority down-rank | `ECU-EN-HEAT`, `ECU-BD-HVAC` | None (QM comfort) | Comfort shed; battery-first preserved |
| Legal OBD/OBM/IUPR | **None** | **None** | `ECU-PT-ECM` / `PCM` (G-03, G-12) | Unaffected |

**Trace:** `REQ-PT-TMS-FUN-001`..`004`, `REQ-PT-TMS-SAF-001`, `REQ-PT-TMS-IF-004`, `UC-TMS-01`..`UC-TMS-06`.

---
