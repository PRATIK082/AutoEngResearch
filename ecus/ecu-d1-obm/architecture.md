# ECU-D1-OBM Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-d1-obm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-d1-obm.md).

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    ECM["ECU PT ECM or PCM homologated host for ECU D1 OBM"] -->|"E2E SecOC evidence request"| ZCU["ZCU FR RL RR actuator and sensor relays"]
    ZCU -->|"CAN FD raw NOx PM DEF and EGR evidence"| ECM
    SCR["ECU PT SCR raw NOx and DEF evidence"] -->|"CAN FD E2E P4"| ECM
    EGR["ECU PT EGR and AEX raw evidence"] -->|"CAN FD E2E P11"| ECM
    ECM -->|"OBM status IUPR EVP objects unencrypted"| DIAG["OBD port via ECU NW DIAG"]
    ECM -->|"Warning text and induction stage"| HMI["HPC COCKPIT display only"]
    ECM -->|"Standstill gated start prevention request"| START["ECM start and torque interlock ASIL D"]
    AUTH["Authorised tester and OTA backend"] -->|"UDS 0x29 or 0x27 write gate"| CGW["ECU NW CGW DoCAN and DoIP"]
    CGW -->|"Signed calibration and RXSWIN"| ECM
    HPC["HPC CENTRAL advisory telemetry mirror only"] -. read only .-> ECM
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer on ECU PT ECM or PCM"]
        S1["SWC D1 OBM EVID QM and ASIL B interface"]
        S2["SWC D1 OBM STATUS QM legislated"]
        S3["SWC D1 OBM IUPR QM legislated"]
        S4["SWC D1 OBM EVP QM and SEC"]
        S5["SWC D1 OBM INDUCE ASIL B interface"]
    end
    subgraph RTE["RTE and VFB with E2E Transformer"]
        E2E["E2E P4 and P11"]
        SECOC["SecOC MAC and freshness"]
    end
    subgraph BSW["Basic Software"]
        COM["CAN FD COM and PduR"]
        DEM["Dem and DCM and FiM"]
        NVM["NvM CRC and dual inverted counters"]
        WDGM["WdgM alive and logical"]
    end
    subgraph HW["Homologated ECM Hardware"]
        HSM["HSM secure boot and signature"]
        CANFD["CAN FD transceivers"]
        OBD["Standard OBD link connector path"]
    end
    S1 --> E2E --> COM
    COM --> CANFD
    S2 --> S3
    S2 --> S4
    S3 --> NVM
    S4 --> NVM
    S2 --> S5
    S5 --> DEM
    S4 --> DEM --> OBD
    S1 --> SECOC
    HSM --> SECOC
    HSM --> S4
    WDGM --> S5
```

```mermaid
flowchart LR
    subgraph EVIDENCE["Evidence and power redundancy topology"]
        P1["Primary PT CAN FD evidence from ECM and ZCU relays"]
        P2["Secondary NOx PM raw channel via SCR and AEX"]
        V1["E2E and SecOC verification gate"]
        V2["Independent plausibility and odometer cross check"]
        ST["OBM status and IUPR dual inverted NvM slots"]
        HV["PWR LV CRITICAL and ECM SBC supply monitor"]
        FB["Fail silent status withhold and retention path"]
    end
    P1 --> V1
    P2 --> V2
    V1 --> ST
    V2 --> ST
    HV -->|"undervoltage or reset"| FB
    V1 -->|"MAC or counter fail"| FB
    V2 -->|"plausibility conflict"| FB
    FB --> ST
```

```mermaid
stateDiagram-v2
    [*] --> BOOT_VERIFY
    BOOT_VERIFY --> ACTIVE_MONITOR : signed_dataset_and_hsm_ok
    BOOT_VERIFY --> PASSIVE_SAFE : boot_or_signature_fail
    ACTIVE_MONITOR --> INTERMEDIATE : monitor_intermediate_status
    ACTIVE_MONITOR --> ERROR_STATUS : monitor_error_matured
    INTERMEDIATE --> ERROR_STATUS : error_matured
    INTERMEDIATE --> ACTIVE_MONITOR : status_recovered
    ERROR_STATUS --> WARNING_LADDER : repair_window_elapsed
    WARNING_LADDER --> INDUCEMENT_ARMED : distance_to_inducement_reached
    INDUCEMENT_ARMED --> START_PREVENTION : standstill_validated_and_2400km_exceeded
    START_PREVENTION --> WARNING_LADDER : authenticated_repair_reset
    ACTIVE_MONITOR --> PASSIVE_SAFE : evidence_invalid_or_nvm_crc_fault
    ERROR_STATUS --> PASSIVE_SAFE : status_ambiguity
    PASSIVE_SAFE --> ACTIVE_MONITOR : evidence_restored_and_dataset_ok
    PASSIVE_SAFE --> [*]
```

**Trace:** `REQ-D1-OBM-SAF-001`, `REQ-D1-OBM-DIA-001`..`005`, `REQ-D1-OBM-IF-001`..`004`, `UC-OBM-01`..`06`.

---
