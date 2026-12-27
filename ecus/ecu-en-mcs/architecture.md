# ECU-EN-MCS Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-mcs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-mcs.md).

## 5. Software Architecture, Power/Signal Path and Mode Logic (SWE.2 / SWE.3)

```mermaid
flowchart TD
    subgraph EDGE["EDGE-LOCAL MCS Inlet Controller AUTOSAR CP ASIL-D"]
        COUPL["SWC-EN-MCS-COUPL: proximity lock thermistors override"]
        SAFE["SWC-EN-MCS-SAFE: HVIL isolation coolant interlock"]
        SESS["SWC-EN-MCS-SESS: 1000BASE-T link and MCS service adapter"]
        DIA["SWC-EN-MCS-DIA: UDS Dem and calibration"]
    end
    subgraph PLAT["Platform and Safety Peripherals"]
        ADC["Redundant ADC and thermistor diagnostics"]
        HW["Dual-inverted hardwired disable and HVIL loop"]
        CRY["HSM secure boot and SecOC"]
        DEM["Dem and FiM"]
        DCM["Dcm and DoIP UDS"]
        NVM["NvM authenticated calibration and RXSWIN"]
    end
    subgraph EXT["External Authorities"]
        EVCC["ECU-EN-ISO15118 EVCC TLS 1.3 mTLS"]
        HVJB["ECU-PT-HV-JB and G4 ECU-SY-SAFE"]
        BMS["ECU-PT-BMS"]
    end
    COUPL --> ADC
    COUPL --> SAFE
    SESS --> EVCC
    SESS --> SAFE
    DIA --> DCM
    DIA --> DEM
    DIA --> NVM
    COUPL --> DEM
    SAFE --> HW
    SAFE --> CRY
    SAFE --> HVJB
    COUPL --> BMS
    DCM --> DIA
    BMS --> COUPL
```

```mermaid
flowchart TD
    THERM["Contact tube and cable temperature channels"] --> PL{"Dual-channel plausibility OK"}
    PL -->|"no"| SAFE["Fail safe: zero current ceiling and hardwired disable"]
    PL -->|"yes"| COOL{"Coolant flow and isolation OK"}
    COOL -->|"no"| SAFE
    COOL -->|"yes"| LINK{"Authenticated EVCC MCS session active"}
    LINK -->|"no"| ZERO["Current ceiling zero and contactor enable inhibited"]
    LINK -->|"yes"| MIN["mcs_current_ceiling = min of thermal BMS HVJB EVSE"]
    MIN --> RANGE{"Within coupler IEC TS 63379 class"}
    RANGE -->|"no"| SAFE
    RANGE -->|"yes"| ENABLE["E2E and SecOC request to ECU-PT-HV-JB"]
    HVIL{"HVIL or override or lock invalid"} -->|"yes"| SAFE
```

```mermaid
stateDiagram-v2
    [*] --> UNPLUGGED
    state "UNPLUGGED: no MCS coupler and IG_OFF" as UNPLUGGED
    state "PRECHECK: proximity lock thermistor coolant and config CRC" as PRECHECK
    state "HANDSHAKE: 1000BASE-T link and EVCC Amd 1 MCS service" as HANDSHAKE
    state "PRECHARGE: HV-JB precharge and isolation check" as PRECHARGE
    state "TRANSFER: derated >1 MW DC or programme-gated V2X" as TRANSFER
    state "DERATE: staged current reduction on thermal rise" as DERATE
    state "SAFE_STOP: gate-driver disable and zero current ceiling" as SAFE_STOP
    state "SERVICE: authenticated 0x29 calibration and offline self-test" as SERVICE
    UNPLUGGED --> PRECHECK: "proximity AND lock_state valid"
    PRECHECK --> SAFE_STOP: "config_crc_invalid OR temp_channel_fault OR coolant_fault"
    PRECHECK --> HANDSHAKE: "precheck_pass"
    HANDSHAKE --> SAFE_STOP: "link_loss OR auth_denied OR tls_downgrade"
    HANDSHAKE --> PRECHARGE: "mcs_service_authorized AND hvil_ok"
    PRECHARGE --> SAFE_STOP: "isolation_below_limit OR precharge_timeout"
    PRECHARGE --> TRANSFER: "hvjb_precharge_done"
    TRANSFER --> DERATE: "inlet_t approaches derate threshold"
    DERATE --> TRANSFER: "temperature recovered"
    DERATE --> SAFE_STOP: "thermal_trip OR channel_disagreement"
    TRANSFER --> SAFE_STOP: "hvil_open OR coolant_loss OR override_active OR unplug"
    SAFE_STOP --> SERVICE: "IG_OFF AND 0x29_authentication_passed"
    SERVICE --> PRECHECK: "calibration_crc_verified"
    SAFE_STOP --> UNPLUGGED: "manual_service_reset AND cable_removed"
```

---
