# ECU-EN-V2G Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-v2g.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-v2g.md).

## 5. ECU Context and Software Architecture

### 5.1 Diagram 4 — End-to-end AC DER export and grid-fault sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant EVCC as "ECU-EN-ISO15118 EVCC"
    participant CCM as "ECU-EN-CCM"
    participant DER as "SWC-EN-V2G-DER"
    participant GRID as "SWC-EN-V2G-GRID"
    participant ISL as "SWC-EN-V2G-ISLAND"
    participant INV as "ECU-EN-V2L Inverter"
    participant SAFE as "ECU-SY-SAFE"
    participant DEM as "Dem"
    CCM->>DER: "cp_state pp_state lock_state with E2E"
    EVCC->>DER: "TLS 1.3 AC DER schedule and signed utility settings"
    DER->>DER: "Verify signature monotonic version and active region"
    DER->>GRID: "bounded P_Q_ceiling and grid_code_region"
    GRID->>ISL: "request export enable after EPS sync and BMS envelope"
    ISL->>ISL: "Check dual inverted enable isolation and comparator window"
    alt "all gates valid"
        ISL->>INV: "export_enable and P_Q_setpoint via E2E CAN FD"
        INV->>GRID: "AC synchronised export current feedback"
        GRID->>EVCC: "delivered energy and meter counter snapshot"
    else "EPS loss or islanding detected"
        ISL->>ISL: "Latch trip and clear dual inverted enable"
        ISL->>INV: "hardwired gate off request"
        ISL->>SAFE: "hardwired shutdown and contactor open request"
        ISL->>DEM: "Dem trip event with EPS voltage and frequency freeze frame"
        EVCC->>DER: "SECC session termination notification"
    end
```

### 5.2 Diagram 5 — Operating mode state machine (SWE.3)

```mermaid
stateDiagram-v2
    state "Grid Disconnected" as GD
    state "EPS Synchronising" as SYNC
    state "Export Ready" as READY
    state "Export Active" as ACTIVE
    state "Ride Through" as RIDE
    state "Grid Trip Lockout" as TRIP
    state "Service And Settings" as SVC
    state "Fail Safe" as FS

    GD --> SYNC : "CP PP lock HVIL isolation and EVCC auth valid"
    SYNC --> READY : "EPS PLL locked and grid profile verified"
    SYNC --> GD : "EPS absent or PLL timeout"
    READY --> ACTIVE : "dual inverted enable and signed P Q schedule"
    READY --> GD : "driver cancels or session ended"
    ACTIVE --> RIDE : "EPS transient inside certified ride-through category"
    RIDE --> ACTIVE : "EPS recovered within ride-through window"
    RIDE --> TRIP : "outside ride-through or active islanding confirmed"
    ACTIVE --> TRIP : "islanding EPS abnormal or isolation fault"
    READY --> TRIP : "comparator trip or dual inverted mismatch"
    TRIP --> FS : "hardwired shutdown pending safe state"
    FS --> SVC : "PARK IG_OFF contactors open diagnostic reset"
    SVC --> GD : "verified reset and calibrated region profile"
    ACTIVE --> GD : "normal dispatch completion"
```

### 5.3 Interface and partitioning contract

| Boundary | Direction | Transport / service | Payload / protection | AUTOSAR partition |
|---|---|---|---|---|
| `ECU-EN-ISO15118` -> `ECU-EN-V2G` | Inbound | 100/1000BASE-T1 + TSN, SOME/IP signal-to-service | `ac_der_schedule`, `signed_dispatch_p_q`, `utility_settings_blob`, `session_id_hash`; TLS 1.3 terminated in EVCC | AP/CP gateway translation; G3 -> G1 bounded numeric adapter |
| `ECU-EN-CCM` -> `ECU-EN-V2G` | Inbound | CAN FD, E2E Profile 4 / 5 + SecOC | `cp_state`, `pp_state`, `lock_state`, `hvil_state` | CP safety partition |
| `ECU-PT-BMS` / `ECU-EN-TSUP` -> `ECU-EN-V2G` | Inbound | CAN FD, E2E + SecOC | `bms_discharge_limit`, `cell_t_max`, `derate_ceiling`, `coolant_flow` | CP safety partition |
| `ECU-EN-V2G` -> `ECU-EN-V2L` | Outbound | CAN FD E2E + hard-wired trip line | `export_enable`, `p_setpoint`, `q_setpoint`, `grid_trip_cmd` | CP ASIL-D safety partition |
| `ECU-EN-V2G` -> `ECU-SY-SAFE` / `ECU-PT-HV-JB` | Outbound | Hard-wired discrete | `grid_disconnect_req`, `hv_shutdown_req` | G4 independent supervisor |
| `ECU-EN-V2G` <-> certified meter / diagnostic tester | Bidirectional | Isolated pulse / serial link; DoIP ISO 13400 + UDS ISO 14229-1:2026 | Energy counts, `0x19` / `0x22` / `0x29` / `0x2E` / `0x31`, RXSWIN DID | CP Dem / Dcm / NvM |

---
