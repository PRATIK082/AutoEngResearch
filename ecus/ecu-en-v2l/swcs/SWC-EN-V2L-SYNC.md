# SWC-EN-V2L-SYNC

**Parent ECU:** `ECU-EN-V2L`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-v2l.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-v2l.md).

### 6.2 `SWC-EN-V2L-SYNC` — Grid Synchronization (V2G Programme Gate)

**Responsibility:** AC phase/frequency/voltage synchronization and BPT setpoint plausibility for programme-gated V2G/V2H; inhibited in plain V2L standalone mode. ASIL-D *(illustrative)*.  
**AUTOSAR partition:** CP Safety SWC, 1 ms *(illustrative)* sync estimator.  
**Interface contract:** reads `grid_v`, `grid_freq`, `bpt_setpoint`, `grid_code_crc`; writes `grid_sync`, `sync_ok`, `sync_inhibit`.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    AC["Grid voltage and frequency sensing"] --> PLL["Phase locked loop and ROCOF estimator"]
    BPT["Authorised BPT setpoint via E2E"] --> LIM["Setpoint plausibility clamp"]
    GC["Authenticated regional grid-code CRC"] --> LIM
    PLL --> CMP["Voltage frequency and phase window check"]
    LIM --> CMP
    CMP --> SYNC["grid_sync and sync_ok"]
    SYNC --> INH["sync_inhibit to SWC-EN-V2L-INV"]
```

#### 6.2.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Sync runnable"] --> B{"V2G programme gate and grid-code CRC valid?"}
    B -->|"no"| OFF["sync_ok false and inhibit V2G export"]
    B -->|"yes"| C{"BPT setpoint inside BMS and grid-code window?"}
    C -->|"no"| OFF
    C -->|"yes"| D{"Grid voltage frequency phase and ROCOF within certified window?"}
    D -->|"no"| OFF
    D -->|"yes"| E["Publish grid_sync true and setpoint to INV"]
```

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant ISO as "ECU-EN-ISO15118 EVCC"
    participant SYNC as "SWC-EN-V2L-SYNC"
    participant INVC as "SWC-EN-V2L-INV"
    participant ISL as "SWC-EN-V2L-ISLAND"
    ISO->>SYNC: "Authorised BPT schedule and active power setpoint"
    SYNC->>SYNC: "PLL lock and grid-code window check"
    alt "Grid synchronized"
        SYNC->>INVC: "sync_ok true and bounded export setpoint"
    else "Out of window"
        SYNC->>ISL: "sync_inhibit and Dem event"
        ISL->>INVC: "Gate-off request"
    end
```

#### 6.2.4 I/O, scheduling, calibration and failure modes

- **Inputs:** `grid_v`, `grid_freq`, `bpt_setpoint`, `grid_code_crc`, `v2g_gate`.
- **Outputs:** `grid_sync`, `sync_ok`, `sync_inhibit`, Dem events.
- **Scheduling:** 1 ms *(illustrative)* PLL update; DTC on sync loss.
- **Calibration (`MOD-EN-V2L-SYNC`):** regional voltage/frequency/ROCOF windows and PLL bandwidth *(assumption)* pending grid-code certification.
- **Failure modes / DTC/UDS:** `DTC-EN-V2L-03` (grid desynchronization), `DTC-EN-V2L-08` (grid-code CRC invalid). UDS `0x22` `grid_sync`, `0x22` `grid_freq`.
