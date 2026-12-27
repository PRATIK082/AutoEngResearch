# SWC-CH-CRASH-PSI5

**Parent ECU:** `ECU-CH-CRASH`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-crash.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-crash.md).

### 5.1 `SWC-CH-CRASH-PSI5` — Dual-Channel PSI5 Acquisition

**Architecture & responsibility.** `R_Psi5Rx` reads two independent parallel PSI5 channels (125 kbps nominal, 189 kbps optional) carrying power and Manchester-encoded current-modulated data over two unshielded wires [R7]. `R_FrameCrc` validates 8–24 data bits plus parity or 3-bit CRC; `R_SatHealth` monitors ~50 mA quiescent current and +20 mA logic-high sink current per satellite, time-stamping frames with 1 µs MCU resolution.

```mermaid
flowchart TD
  A["PSI5 channel A two-wire satellites"] --> B["R_Psi5Rx A Manchester decode"]
  C["PSI5 channel B two-wire satellites"] --> D["R_Psi5Rx B Manchester decode"]
  B --> E["R_FrameCrc parity or 3-bit CRC"]
  D --> E
  F["Satellite current and timing monitor"] --> G["R_SatHealth dropout and sink current"]
  E --> H{"Frame valid and within timing window"}
  H -- "Yes" --> I["Timestamped satellite accel to CLASS and SAFING"]
  H -- "No" --> J["Drop frame and Dem B0003 illustrative"]
  G --> K["Satellite status vector to CLASS"]
```

**Decision flowchart (satellite validation and fail-safe).**

```mermaid
flowchart TD
  S["1 ms PSI5 supervision"] --> A{"Channel A and B frame CRC OK"}
  A -- "No" --> B{"Single channel lost"}
  B -- "Yes" --> C["Degraded discriminator and B0003"]
  B -- "No" --> D["Inhibit dependent firing loops and B0003"]
  A -- "Yes" --> E{"Satellite current within 50 mA plus 20 mA window"}
  E -- "No" --> D
  E -- "Yes" --> F{"Timestamp delta within window"}
  F -- "No" --> C
  F -- "Yes" --> G["Publish validated satellite pulse data"]
```

**Sequence diagram (satellite dropout).**

```mermaid
sequenceDiagram
  participant SAT as PSI5 satellite accelerometer
  participant PSI as SWC-CH-CRASH-PSI5
  participant CLS as SWC-CH-CRASH-CLASS
  participant SAF as SWC-CH-CRASH-SAFING
  participant DEM as Dem
  SAT->>PSI: Manchester frames 125 kbps with 3-bit CRC
  PSI->>CLS: Timestamped acceleration 1 us resolution
  PSI->>SAF: Satellite health vector
  Note over SAT,PSI: Inject satellite wiring break
  SAT--xPSI: No frames and sink current absent
  PSI->>DEM: Report B0003 satellite dropout illustrative
  PSI->>CLS: Satellite NOT_OK degraded discriminator
  CLS->>SAF: Inhibit dependent deployment zone
```

**Interface / calibration / failure modes.** IN: two PSI5 channels, satellite current sense; OUT: timestamped acceleration pulses, `CH_CRASH_SatHealth`. Calibration: `Psi5Baud` 125/189 kbps [R7], `FrameTimeoutMs` *(assumption)*, `SinkCurrentThreshMa` 20 [R7]. Failure: CRC/parity error → drop frame + `B0003` *(illustrative)*; dual-channel loss → inhibit satellite-dependent firing loops while internal accelerometers continue EDR logging.
