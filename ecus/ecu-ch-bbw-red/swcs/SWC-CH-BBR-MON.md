# SWC-CH-BBR-MON

**Parent ECU:** `ECU-CH-BBW-RED`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-bbw-red.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-bbw-red.md).

### 5.1 `SWC-CH-BBR-MON` — Primary Health Monitor

**Architecture & responsibility.** Receives mirrored primary status (`CH_BBW_ActState`, `CH_BBW_ClampAct`, `CH_BBW_SupplyOk`, heartbeat) over the independent CAN FD bus via `SWC-CH-BBR-DIA`. `R_PriHeartbeat` checks freshness and counter continuity; `R_ClampCompare` compares commanded versus achieved clamp and transverse asymmetry `> 25 %` of the higher value at `>= 2 m/s²` [R3]; `R_SupervisorVerdict` aggregates E2E, watchdog and supply verdicts into a debounced `PrimaryHealth` enum.

```mermaid
flowchart TD
  A["Independent CAN FD primary status P05 SecOC"] --> B["R_PriHeartbeat freshness and counter"]
  C["Backup local supply and clock monitor"] --> D["R_SupervisorVerdict"]
  B --> E{"Heartbeat and E2E valid"}
  E -- "No" --> F["PrimaryHealth NOT_OK and C1A01"]
  E -- "Yes" --> G{"Clamp deviation or asymmetry beyond threshold"}
  G -- "No" --> H["R_ClampCompare continue supervision"]
  G -- "Yes" --> I{"Persists beyond debounce assumption"}
  I -- "No" --> H
  I -- "Yes" --> F
  H --> D
  D --> J["CH_BBR_PrimaryHealth to DEM and EMS"]
  F --> J
  J --> K["Dem event and freeze frame"]
```

**Decision flowchart (independence guard).**

```mermaid
flowchart TD
  S["10 ms supervision cycle"] --> T{"Own supply and lockstep OK"}
  T -- "No" --> U["Backup fail-silent and inhibit dual-inverted enable"]
  T -- "Yes" --> V{"Primary heartbeat within 2 cycles illustrative"}
  V -- "No" --> W["Confirm primary loss over debounce"]
  V -- "Yes" --> X{"Achieved clamp matches primary command"}
  X -- "No" --> W
  X -- "Yes" --> Y["PrimaryHealthy and standby"]
  W --> Z{"DFA independence flags valid"}
  Z -- "No" --> U
  Z -- "Yes" --> AA["Request handover to DEM and report C1A01"]
```

**Sequence diagram (primary loss detection).**

```mermaid
sequenceDiagram
  participant PRI as ECU-CH-BBW primary
  participant BUS as Independent CAN FD safety bus
  participant DIA as SWC-CH-BBR-DIA
  participant MON as SWC-CH-BBR-MON
  participant DEM as SWC-CH-BBR-DEM
  participant DEMEM as Dem and EDR
  PRI->>BUS: CH_BBW_ActState and heartbeat P05 SecOC
  BUS->>DIA: Verified primary status
  DIA->>MON: PrimaryHealth inputs
  Note over PRI,MON: Inject primary supply loss and lockstep fault
  PRI--xBUS: Heartbeat stops
  DIA->>MON: NONEWDATA and freshness fail
  MON->>DEMEM: Report C1A01 with freeze frame
  MON->>DEM: PrimaryHealth NOT_OK after debounce
  DEM->>DEM: Dual-inverted handover authorisation
```

**Interface / calibration / failure modes.**

| Direction | Signal / port | Unit / protection | Cycle *(illustrative)* |
|---|---|---|---|
| IN | `CH_BBW_ActState`, `CH_BBW_ClampAct`, `CH_BBW_SupplyOk`, `CH_BBW_Heartbeat` | enum, kN, bool, counter; E2E P05 + SecOC [R6][R7] | 5 / 10 ms |
| IN | Own supply voltage, clock monitor, lockstep compare, `WdgM` alive | V, bool, bool; hardware safety monitor | 10 ms |
| OUT | `CH_BBR_PrimaryHealth` (to `DEM`, `EMS`) | enum; internal RTE with E2E mirror | 10 ms |
| Calibration | `HeartbeatTimeoutCycles` 2 *(illustrative)*, `ClampDevTolPct` *(illustrative)*, `PriLossDebounceMs` *(assumption)*, `AsymThresholdPct` 25 % [R3] | Signed `NvM` DIDs via `0x2E` under `0x27`/`0x29` | At `LV_INIT` / service |

Failure modes: primary PDU CRC/counter error or freshness rollback → ignore frame, `U0121` *(canonical)*, `0x19 0x04`; own lockstep or clock fault → backup fail-silent, `C1A08` *(illustrative)*; persistent asymmetric clamp → `C1A05` *(illustrative)* and escalation to EMS emergency function.
