# SWC-CH-TPMS-BATT

**Parent ECU:** `ECU-CH-TPMS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-tpms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-tpms.md).

### 6.3 `SWC-CH-TPMS-BATT` — Transmitter Battery and RF Health

**Purpose:** supervise per-wheel transmitter battery status, RSSI trend and receiver health to ensure warning windows and malfunction detection remain valid over transmitter lifetime. **Implements**: `REQ-TPMS-FUN-003`, `REQ-TPMS-ENV-004`.

```mermaid
flowchart LR
  RF["Frame battery flag and RSSI"] --> TREND["Battery voltage trend and RSSI history"]
  TEMP["Ambient temperature"] --> COMP["Temperature compensated battery estimate"]
  TREND --> COMP
  COMP --> LOW{"Battery below threshold"}
  LOW -->|"YES"| MAL["Report low battery and start malfunction timer"]
  LOW -->|"NO"| OK["Publish transmitter health OK"]
  RX["Receiver health and wake coil current"] --> RXCHK{"Receiver self test OK"}
  RXCHK -->|"NO"| MAL
  RXCHK -->|"YES"| OK
```

```mermaid
flowchart TD
  START["10 s transmitter health runnable"] --> RX{"Receiver and wake coil self test OK"}
  RX -->|"NO"| SAFE["Fail safe: receiver malfunction, tell tale via PRES, default radius via RELEARN"]
  RX -->|"YES"| BATT{"Per wheel battery and RSSI trend plausible"}
  BATT -->|"NO"| SAFE
  BATT -->|"YES"| LOW{"Battery below low threshold"}
  LOW -->|"YES"| WARN["Set low battery flag and Dem C0750 plus corner"]
  LOW -->|"NO"| OK["Publish health OK"]
  SAFE --> MAL["Malfunction timer to PRES"]
  WARN --> MAL
  OK --> END["Health published to PRES and RELEARN"]
  MAL --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant TX as Wheel transmitter RR
  participant RF as SWC CH TPMS RF
  participant BATT as SWC CH TPMS BATT
  participant PRES as SWC CH TPMS PRES
  participant REL as SWC CH TPMS RELEARN
  TX->>RF: Frame with battery flag and RSSI
  RF->>BATT: Battery flag RSSI and temperature
  BATT->>BATT: Temperature compensated trend estimate
  Note over TX,REL: Inject transmitter battery depletion at cold soak
  TX-->>RF: Low battery flag and degraded RSSI
  BATT->>PRES: Transmitter malfunction indicator
  BATT->>REL: Confidence low on wheel ID reading
  PRES->>PRES: Malfunction tell tale per regulatory window
  REL->>REL: Publish default radius factor 1.0 if stale
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_TPMS_BattFlag`, `CH_TPMS_RSSI`, `CH_TPMS_Temp`, receiver self-test status | bitfield, dBm, C, bool | Internal VFB + ADC | 10 s *(illustrative)* |
| Out | `CH_TPMS_TransmitterHealth`, `CH_TPMS_MalfunctionInd` | bitfield, bool | Internal VFB -> `PRES`, `RELEARN` | 10 s *(illustrative)* |

**Scheduling & calibration:** `Task_TpmsBatt` 10 s *(illustrative)*, WCET 0.2 ms *(illustrative)*; calibration: low battery flag threshold, RSSI trend window, temperature compensation coefficients *(illustrative)*.

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Transmitter battery low | Battery flag or RSSI trend below threshold | Malfunction tell-tale via `PRES`, warn driver | `C0750`–`C0765` |
| LF wake coil / receiver fault | Self-test current out of range | Malfunction tell-tale, default radius via `RELEARN` | `U0121` |
