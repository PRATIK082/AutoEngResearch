# SWC-CH-HYDF-MON

**Parent ECU:** `ECU-CH-HYDF`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-hydf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-hydf.md).

### 5.3 `SWC-CH-HYDF-MON` — Energy Reserve and Independence Supervisor

**Architecture & responsibility.** `R_ReserveAdcCompare` cross-checks two independent ADC channels for reserve voltage/current/temperature; `R_IndepFlags` verifies separate eFuse, clock, bus and sensor reference status for ISO 26262-9:2018 Clause 7 DFA [R6]; `R_AsymCheck` monitors transverse hydraulic asymmetry `> 25 %` at `>= 2 m/s²` [R2]; `R_SupervisorVerdict` aggregates E2E, watchdog, lockstep and supply verdicts into a debounced `ReserveHealth` enum.

```mermaid
flowchart TD
  A["Independent CAN FD primary status P05 SecOC"] --> B["E2E P05 and SecOC verdict"]
  C["Dual reserve ADC and eFuse monitors"] --> D["R_ReserveAdcCompare"]
  E["Independent clock reset and lockstep compare"] --> F["R_IndepFlags DFA gates"]
  B --> G{"E2E SecOC and ADC agree"}
  D --> G
  G -- "No" --> H["ReserveHealth NOT_OK and fail open hydraulic default"]
  G -- "Yes" --> I{"Independence flags and watchdog healthy"}
  F --> I
  I -- "No" --> H
  I -- "Yes" --> J{"Asymmetry above 25 percent at decel at least 2 m/s2"}
  J -- "Yes" --> K["C1A05 and escalate to EMS"]
  J -- "No" --> L["ReserveHealth OK and continue supervision"]
  H --> M["C1A01 and EDR snapshot"]
```

**Sequence diagram (independence supervision and DFA fault).**

```mermaid
sequenceDiagram
  participant RES as Dual reserve ADC
  participant CLK as Independent clock and lockstep
  participant DIA as SWC-CH-HYDF-DIA
  participant MON as SWC-CH-HYDF-MON
  participant HYD as SWC-CH-HYDF-HYD
  participant DEMEM as Dem and EDR
  RES->>MON: Channel A and channel B reserve readings
  CLK->>MON: Independent clock and lockstep compare verdict
  DIA->>MON: E2E P05 and SecOC verified primary status
  Note over RES,MON: Inject common-cause eFuse or clock fault
  MON->>MON: R_SupervisorVerdict debounce and DFA flags
  MON->>HYD: ReserveHealth NOT_OK and zero dual inverted enable
  MON->>DEMEM: C1A01 fail open hydraulic default and freeze frame
```

**Interface / calibration / failure modes.** IN: dual reserve ADC, eFuse and supply state, clock/lockstep compare, primary PDU via `DIA`; OUT: `CH_HYDF_ReserveHealth`, `CH_HYDF_DfaFlags`, `CH_HYDF_AsymFault`. Calibration: `AdcDeltaTolPct` *(illustrative)*, `HeartbeatTimeoutCycles` 2 *(illustrative)*, `PriLossDebounceMs` *(assumption)*, `AsymThresholdPct` 25 [R2]. Failure: ADC divergence → conservative voltage-only estimation + `C1A06` *(illustrative)*; independence flag loss → fail-open hydraulic default, inhibit electronic backup + `C1A08` *(illustrative)*.
