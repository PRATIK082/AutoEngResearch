# SWC-D1-OBM-EVID

**Parent ECU:** `ECU-D1-OBM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-d1-obm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-d1-obm.md).

### 6.1 `SWC-D1-OBM-EVID` — Time-Resolved NOx/PM Evidence Acquisition and Plausibility

**ASIL:** QM (legislated) with ASIL-B *(illustrative)* interface guards · **Partition:** AUTOSAR CP R24-11 on `ECU-PT-ECM`/`PCM` · **Function:** acquire, authenticate and plausibility-check raw time-resolved emissions evidence from ECM/PCM, `ECU-PT-SCR`, `ECU-PT-EGR`, `ECU-PT-AEX`, `ECU-PT-TC`, `ECU-PT-FUEL` and ZCU relays.

#### Block architecture

```mermaid
flowchart LR
    CAN["CAN FD evidence PDUs P4 and P11"] --> E2E["E2E CRC counter and timeout check"]
    E2E --> SEC["SecOC MAC and freshness check"]
    SEC --> DECODE["Little endian signal decoding"]
    DECODE --> PLAUS["Range slope and odometer plausibility"]
    PLAUS --> BUFFER["Time resolved evidence ring buffer"]
    BUFFER --> PUB["Verified evidence set to STATUS IUPR EVP"]
    E2E -->|"fail"| FAULT["ObmEvidenceInvalid Dem event"]
    SEC -->|"replay"| FAULT
    PLAUS -->|"conflict"| FAULT
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ObmEvidence_Run 100 ms"] --> E2E["E2E CRC and counter valid"]
    E2E -->|no| HOLD["Mark source invalid and withhold status claim"]
    E2E -->|yes| MAC["SecOC MAC and freshness valid"]
    MAC -->|no| HOLD
    MAC -->|yes| RANGE["NOx PM DEF odometer in calibrated range"]
    RANGE -->|no| HOLD
    RANGE -->|yes| SLOPE["Rate of change physically plausible"]
    SLOPE -->|no| HOLD
    SLOPE -->|yes| AGG["Aggregate time resolved evidence set"]
    AGG --> PUB["Publish to STATUS IUPR EVP with timestamp"]
    HOLD --> DEM["Log ObmEvidenceInvalid and notify IDS mirror"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SCR as "ECU PT SCR"
    participant ZCU as "ZCU FR RL RR relays"
    participant RTE as "RTE E2E and SecOC"
    participant EVID as "SWC D1 OBM EVID"
    participant STATUS as "SWC D1 OBM STATUS"
    SCR->>RTE: "Obm_NoxTimeRes_ppm and Obm_DefDose_gps E2E P4"
    ZCU->>RTE: "Obm_PmSoot_mgKm and Obm_AuxSignals E2E P11"
    RTE->>EVID: "Verified PDUs and E2E status"
    alt MAC or plausibility fail
        EVID->>STATUS: "EvidenceWithheld with source PDU ID"
        EVID->>RTE: "ObmEvidenceInvalid Dem event"
    else Evidence valid
        EVID->>STATUS: "Time resolved NOx PM auxiliary frame with timestamp"
        STATUS-->>EVID: "EvidenceAck and monitor family tag"
    end
```

#### State / timing view (100 ms acquisition cage)

```mermaid
stateDiagram-v2
    [*] --> WAIT_FRAME
    WAIT_FRAME --> CHECK_E2E : can_fd_frame_received
    CHECK_E2E --> CHECK_MAC : e2e_ok
    CHECK_E2E --> INVALID : e2e_fail
    CHECK_MAC --> CHECK_PLAUS : mac_fresh_ok
    CHECK_MAC --> INVALID : mac_replay
    CHECK_PLAUS --> VALID : plausibility_ok
    CHECK_PLAUS --> INVALID : plausibility_fail
    VALID --> WAIT_FRAME : evidence_published
    INVALID --> WAIT_FRAME : event_logged
```

| Aspect | Specification |
|---|---|
| Inputs | `Obm_NoxTimeRes_ppm`, `Obm_PmSoot_mgKm`, `Obm_DefDose_gps`, `Obm_Odometer_km`, `Obm_MonitorReady_Bitmap`, `Obm_AuxSignals`, `SupplyVoltage_V`, `E2E_Status`, `SecOC_Status` |
| Outputs | `ObmVerifiedEvidenceSet`, `ObmEvidenceValid`, `ObmEvidenceInvalid`, source PDU diagnostic record |
| Scheduling | 100 ms periodic *(illustrative)*; WCET 1.5 ms *(assumption)*; timeout 3 missed frames / 300 ms *(illustrative)* |
| Calibration | `NoxMaxSlope_ppmPerS`, `OdometerMaxJump_km`, `EvidenceWindow_ms` *(all illustrative)*; evidence PDU profile table from `G-13` |
| Failure modes | CAN FD frame loss, E2E counter wrap, SecOC replay, NOx sensor drift, odometer rollback, ZCU spoofed status |
| DTC / UDS | Local Dem `ObmEvidenceInvalid`; **no regulated OBD DTC or OBM status from ZCU**; DID `0xF5A0` status read only |
