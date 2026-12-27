# SWC-EN-PWR-WAKE

**Parent ECU:** `ECU-EN-PWR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-pwr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-pwr.md).

### 6.3 `SWC-EN-PWR-WAKE` — Wake Reason Classification and Session Deferral

**Responsibility:** classify wake sources, count and suppress spurious wakes, enforce OTA/EVSE session deferral when startability margin is insufficient. QM / ASIL-B *(illustrative)*.  
**AUTOSAR partition:** AP non-safety / ASIL-B partition with event-driven `OnWakeReason` runnable.  
**Interface contract:** consumes raw wake flags from `ECU-EN-CCM`, PEPS, timer, telematics and `ECU-SY-OTA`; writes `wake_reason`, `spurious_wake_cnt`, `ota_deferred`.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    FLG["PEPS Door Timer Plug Telematics OTA flags"] --> DEB["Wake source debounce and glitch filter"]
    IBS["IBS startability margin"] --> POL["Session deferral policy"]
    DEB --> CLS["Wake reason classifier"]
    CLS --> CNT["Spurious wake counter"]
    POL --> CLS
    CLS --> OUT["wake_reason ota_deferred evse_deferred"]
    CNT --> DEM["Dem spurious wake event"]
```

#### 6.3.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Wake flag asserted"] --> B{"Debounce window passed?"}
    B -->|"no"| C["Increment spurious_wake_cnt and return to REST"]
    B -->|"yes"| D{"Startability margin above session floor?"}
    D -->|"no"| E["Defer OTA and EVSE sessions and hold REST"]
    D -->|"yes"| F["Classify wake reason and notify SWC-EN-PWR-MODE"]
    C --> DEM["Dem event if counter exceeds threshold"]
    E --> DEM
```

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant SRC as "Wake Source PEPS or OTA"
    participant WAKE as "SWC-EN-PWR-WAKE"
    participant IBS as "ECU-EN-IBS"
    participant MODE as "SWC-EN-PWR-MODE"
    participant DEM as "AP Dem"
    SRC->>WAKE: "Wake flag and source ID"
    WAKE->>WAKE: "Debounce and plausibility check"
    IBS->>WAKE: "startability_ok and lv_soc"
    alt "Valid wake and margin OK"
        WAKE->>MODE: "OnWakeReason classified"
    else "Glitch or low startability"
        WAKE->>DEM: "Log spurious wake or deferred session"
        WAKE->>MODE: "Stay in REST with ota_deferred true"
    end
```

#### 6.3.4 I/O, scheduling, calibration and failure modes

- **Inputs:** raw wake flags, `startability_ok`, `lv_soc`, `hv_contactors_open`, `park_state`.
- **Outputs:** `wake_reason`, `spurious_wake_cnt`, `ota_deferred`, `evse_deferred`.
- **Scheduling:** event-driven with 50 ms *(illustrative)* debounce window.
- **Calibration (`MOD-EN-PWR-WAKE`):** debounce window, spurious-wake threshold, OTA precondition floors — SOC >= 30 % *(illustrative)*, 12 V >= 12.4 V *(illustrative)*.
- **Failure modes / DTC/UDS:** `DTC-EN-PWR-02` (spurious wake / drain), `DTC-EN-PWR-07` (OTA precondition unmet). UDS `0x22` `wake_reason`, `ota_deferred`.
