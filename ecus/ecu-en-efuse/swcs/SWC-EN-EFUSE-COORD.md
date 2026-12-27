# SWC-EN-EFUSE-COORD

**Parent ECU:** `ECU-EN-EFUSE`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-efuse.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-efuse.md).

### 6.3 `SWC-EN-EFUSE-COORD` — Power-Mode Shed Arbitration and Cross-Zone Status

**Responsibility:** validates `ECU-EN-PWR` shed commands and `ECU-EN-IBS` startability, executes deterministic group shed tables and publishes cross-zone status. AUTOSAR CP ASIL-B protection path with QM comfort status *(illustrative split)*. **Interface contract:** CAN FD `shed_req`, `power_mode`, `lv_soc`, `startability_ok` with E2E; `shed_bitmap` and `channel_on_mask` to `SWC-EN-EFUSE-LIM`; `zone_fault_status` back to `ECU-EN-PWR`.

```mermaid
flowchart TD
    RX["CAN FD shed_req and lv_soc"] --> E2E{"E2E CRC counter and timeout OK"}
    E2E -->|"no"| LOCAL["Apply locally stored conservative shed table"]
    E2E -->|"yes"| START{"startability_ok and critical rail OK"}
    START -->|"no"| LOCAL
    START -->|"yes"| MAP["Map shed_level to zone group table"]
    MAP --> WHITE{"Critical whitelist feed affected"}
    WHITE -->|"yes"| KEEP["Exclude whitelist and raise diagnostic event"]
    WHITE -->|"no"| EMIT["Publish channel_on_mask and executed shed_bitmap"]
    LOCAL --> EMIT
```

```mermaid
flowchart TD
    LVL{"shed_level from ECU-EN-PWR"} -->|"0"| ALL["All groups enabled subject to channel faults"]
    LVL -->|"1"| G1["Disable SHED-1 comfort feeds"]
    LVL -->|"2"| G2["Disable SHED-1 and SHED-2"]
    LVL -->|"3"| G3["Disable SHED-1..3 and retain HV control aux"]
    LVL -->|"4"| G4["Disable SHED-1..4 except critical whitelist"]
    G1 --> CHECK{"Critical whitelist preserved"}
    G2 --> CHECK
    G3 --> CHECK
    G4 --> CHECK
    CHECK -->|"no"| SAFE["Fallback to safe whitelist-only mask"]
    CHECK -->|"yes"| OUT["Shed command to LIM and status to PWR"]
```

```mermaid
sequenceDiagram
    participant PWR as "ECU-EN-PWR"
    participant IBS as "ECU-EN-IBS"
    participant COORD as "SWC-EN-EFUSE-COORD"
    participant LIM as "SWC-EN-EFUSE-LIM"
    PWR->>COORD: "shed_req E2E protected"
    IBS->>COORD: "lv_soc startability_ok"
    COORD->>COORD: "Verify E2E and critical whitelist"
    alt "E2E loss or startability not OK"
        COORD->>LIM: "conservative local shed mask"
    else "valid arbitration"
        COORD->>LIM: "mapped channel_on_mask"
    end
    LIM-->>COORD: "executed_shed_bitmap"
    COORD-->>PWR: "zone_shed_ack"
```
