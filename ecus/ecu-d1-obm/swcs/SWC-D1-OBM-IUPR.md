# SWC-D1-OBM-IUPR

**Parent ECU:** `ECU-D1-OBM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-d1-obm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-d1-obm.md).

### 6.3 `SWC-D1-OBM-IUPR` — IUPR Numerator / Denominator Bookkeeping

**ASIL:** QM (legislated) · **Partition:** AUTOSAR CP R24-11 on `ECU-PT-ECM`/`PCM` · **Function:** maintain per-monitor numerator/denominator pairs under UN R83 Annex 11, enforce the 0.1 floor and protect counters with CRC/dual-inverted NvM storage.

#### Block architecture

```mermaid
flowchart LR
    QUAL["Monitor qualification flags from STATUS"] --> DEN["Specific and general denominator evaluator"]
    DEN --> NUM["Numerator increment on valid completion"]
    NUM --> FLOOR["0.1 floor and saturation guard"]
    FLOOR --> SLOT["Dual inverted NvM active and shadow slots"]
    SLOT --> CRC["CRC and read back verification"]
    CRC --> REPORT["IUPR snapshot to EVP and OBD"]
    CRC -->|"CRC fail"| FREEZE["Freeze counters and IuprIntegrityFault"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["IuprBook_Run on drive cycle event"] --> SLOT["Active and shadow slot valid"]
    SLOT -->|no| FREEZE["Freeze counters and log IuprIntegrityFault"]
    SLOT -->|yes| GEN["General denominator conditions met"]
    GEN -->|yes| INC_DEN["Increment specific and general denominator with saturation"]
    GEN -->|no| CHECK_FLOOR["Check ratio floor"]
    INC_DEN --> NUM["Monitor completed and valid"]
    NUM -->|yes| INC_NUM["Increment numerator bounded by denominator"]
    NUM -->|no| CHECK_FLOOR
    INC_NUM --> CHECK_FLOOR
    CHECK_FLOOR -->|"ratio below 0.1 floor"| CAP["Cap denominator to floor bound"]
    CHECK_FLOOR -->|"ratio ok"| COMMIT["Commit shadow with inverted enable and CRC"]
    CAP --> COMMIT
    COMMIT --> VERIFY["Read back matches shadow"]
    VERIFY -->|no| FREEZE
    VERIFY -->|yes| REPORT["Publish IUPR snapshot"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant STATUS as "SWC D1 OBM STATUS"
    participant IUPR as "SWC D1 OBM IUPR"
    participant NVM as "NvM CRC and dual slots"
    participant DIAG as "OBD and UDS reader"
    STATUS->>IUPR: "Monitor completion and denominator qualification"
    IUPR->>NVM: "Read active slot and verify CRC plus inverted enable"
    alt Slot invalid
        IUPR->>STATUS: "IuprIntegrityFault and counters frozen"
        IUPR-->>DIAG: "IUPR status unavailable no fabricated ratio"
    else Slot valid
        IUPR->>NVM: "Write shadow slot with incremented counters and CRC"
        NVM-->>IUPR: "Read back verified"
        IUPR-->>STATUS: "IUPR ratio and integrity ok"
        IUPR-->>DIAG: "Unencrypted IUPR numerator and denominator"
    end
```

#### State / timing view (cycle-boundary task)

```mermaid
stateDiagram-v2
    [*] --> LOAD_SLOT
    LOAD_SLOT --> CRC_CHECK : active_slot_loaded
    CRC_CHECK --> FROZEN : crc_or_inverted_enable_bad
    CRC_CHECK --> EVALUATE : slot_ok
    EVALUATE --> UPDATE_SHADOW : denominator_or_numerator_due
    EVALUATE --> LOAD_SLOT : no_update_due
    UPDATE_SHADOW --> COMMIT : floor_and_saturation_applied
    COMMIT --> FROZEN : readback_mismatch
    COMMIT --> LOAD_SLOT : readback_ok
    FROZEN --> LOAD_SLOT : authenticated_recovery
```

| Aspect | Specification |
|---|---|
| Inputs | `MonitorCompletion`, `GeneralDenominatorConditions`, `SpecificDenominatorConditions`, `IgnitionCycle`, `Odometer_km`, `NvMActiveSlot` |
| Outputs | `IuprNumerator`, `IuprDenominator`, `IuprRatio`, `IuprIntegrityOk`, `IuprIntegrityFault` |
| Scheduling | Cycle-boundary event plus 1 s supervision *(illustrative)*; WCET 1.0 ms *(assumption)*; atomic NvM double-buffer commit |
| Calibration | Per-monitor specific denominator definitions, general denominator enable criteria, saturation cap *(all UN R83 Annex 11 / illustrative)*; 0.1 ratio floor from UN R83 Annex 11 |
| Failure modes | NvM bit flip, counter wrap, unauthorised clear, partial write on undervoltage, denominator inflation attack |
| DTC / UDS | Local Dem `IuprIntegrityFault`; DID `0xF5A1` IUPR snapshot *(illustrative)*; clearing requires `0x29` Authentication or `0x27` SecurityAccess |
