# SWC-EN-MCS-SAFE

**Parent ECU:** `ECU-EN-MCS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-mcs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-mcs.md).

### 6.2 `SWC-EN-MCS-SAFE` — HVIL, Isolation and Contactor Interlock Supervisor

**Responsibility:** supervises hardwired HVIL, validated `ECU-EN-IMD` isolation resistance, coolant interlock, BMS/HV-JB E2E signals and `SWC-EN-MCS-COUPL` readiness; commands the dual-inverted hardwired gate-driver disable with FTTI < 20 ms *(illustrative)*; latches safe state until a distinct service reset. AUTOSAR CP / ASIL-D *(illustrative)*, independent G4 interface. **Interface contract:** `HVIL_Raw`, `Isol_R_Ohm_Per_V`, `Coolant_Ok`, `THC_Thermal_Ceiling`, `mcs_current_ceiling` outputs; `Safe_Disable_H` / `Safe_Disable_L` hardwired outputs to `ECU-PT-HV-JB` and `ECU-SY-SAFE`; Dem events.

```mermaid
flowchart TD
    IN["HVIL isolation coolant thermal and E2E inputs"] --> LATCH{"Safety fault previously latched"}
    LATCH -->|"yes"| DIS["Dual-inverted hardwired disable and zero ceiling"]
    LATCH -->|"no"| HVIL{"HVIL closed and lock valid"}
    HVIL -->|"no"| DIS
    HVIL -->|"yes"| ISO{"Isolation >= 100 Ohm per V DC and coolant OK"}
    ISO -->|"no"| DIS
    ISO -->|"yes"| E2E{"CAN FD E2E and SecOC valid"}
    E2E -->|"no"| DIS
    E2E -->|"yes"| CLR{"THC_Thermal_Ceiling > 0"}
    CLR -->|"no"| DIS
    CLR -->|"yes"| EN["Enable contactor request path"]
    DIS --> RESET{"IG_OFF and manual service reset"}
    RESET -->|"no"| DIS
    RESET -->|"yes"| IN
```

```mermaid
flowchart TD
    FAULT["Any ASIL-D fault: thermal HVIL isolation coolant E2E"] --> HW["Assert dual-inverted Safe_Disable_H and Safe_Disable_L"]
    HW --> ZERO["Broadcast mcs_current_ceiling zero over E2E CAN FD"]
    ZERO --> LATCH["Latch fault and write Dem freeze frame"]
    LATCH --> RES{"Manual service reset with IG_OFF and fault cleared"}
    RES -->|"no"| HW
    RES -->|"yes"| REC["Release latch only after precheck pass"]
```

```mermaid
sequenceDiagram
    participant IMD as "ECU-EN-IMD"
    participant COUPL as "SWC-EN-MCS-COUPL"
    participant SAFE as "SWC-EN-MCS-SAFE"
    participant HVJB as "ECU-PT-HV-JB and G4 ECU-SY-SAFE"
    participant DIA as "SWC-EN-MCS-DIA"
    IMD->>SAFE: "isol_r_ohm_per_v and imd_status"
    COUPL->>SAFE: "THC_Thermal_Ceiling Derate_State"
    alt "isolation below limit OR HVIL open OR thermal fault OR E2E loss"
        SAFE->>HVJB: "Hardwired Safe_Disable_H L within FTTI"
        SAFE->>HVJB: "E2E mcs_current_ceiling zero"
        SAFE->>DIA: "Latched DTC and freeze frame"
    else "all interlocks valid"
        SAFE->>HVJB: "E2E contactor_enable_request with ceiling"
    end
```
