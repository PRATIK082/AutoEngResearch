# SWC-EN-PYRO-SAFE

**Parent ECU:** `ECU-EN-PYRO`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-pyro.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-pyro.md).

### 6.2 `SWC-EN-PYRO-SAFE` — Independent Safety MCU, Safing Sensor and Cross-Check

**Responsibility:** executes on the independent safety MCU with separate clock and supply; acquires the analogue safing sensor through a window comparator outside main-MCU control, cross-checks `SWC-EN-PYRO-ARM` plausibility, drives `SafeFire` into the discrete AND gate and supervises the external watchdog. AUTOSAR CP ASIL-D OS-Application *(illustrative)*. **Interface contract:** `SafingSensor_Raw`, `SafingWindow_OK`, `CrossCheck_Request/Response`, `SafeFireEnable`, watchdog servicing via `WdgM`; any cross-check mismatch or watchdog expiry forces `SafeFireEnable` low and Dem event.

```mermaid
sequenceDiagram
    participant ARM as "SWC-EN-PYRO-ARM main MCU"
    participant SENSOR as "Safing sensor window comparator"
    participant SAFE as "SWC-EN-PYRO-SAFE safety MCU"
    participant GATE as "Discrete AND gate"
    participant WDG as "External watchdog"
    SAFE->>SENSOR: "Sample dual safing channels"
    SENSOR-->>SAFE: "SafingWindowOK and raw levels"
    ARM->>SAFE: "Plausibility word and sequence counter"
    SAFE->>SAFE: "Check counter freshness and independent criteria"
    alt "Safing valid and cross check matches"
        SAFE->>GATE: "Assert SafeFireEnable"
        SAFE->>WDG: "Servicing within independent deadline"
    else "Safing out of window or mismatch or timeout"
        SAFE->>GATE: "Deassert SafeFireEnable"
        SAFE->>ARM: "CrossCheckReject reason"
    end
    WDG-->>SAFE: "Independent reset on deadline miss"
```
