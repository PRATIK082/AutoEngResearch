# SWC-ZFR-THERM-PWR

**Parent ECU:** `ZCU-FR`  
> Canonical package generated from 01d dossier. Source of truth: [zcu-fr.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-fr.md).

### 6.2 `SWC-ZFR-THERM-PWR` — Heat-Pump, Coolant & ZONE-FR Power / eFuse Supervisor

**Allocation & partition:** AUTOSAR CP ASIL-D power partition plus safety-island hardware veto · **ASIL / SEC** *(illustrative)*: ASIL-D / P1 · **Primary requirements:** `REQ-ZFR-FR-003`, `REQ-ZFR-ENV-001`, `REQ-ZFR-ENV-002`, `REQ-ZFR-ENV-004` · **Domain SWC ancestors:** `SWC-ZC-PWR-EFUSE`

Sequences `ZONE-FR-LOAD` and `ZONE-FR-PWR` eFuse channels on validated wake, arbitrates heat-pump compressor and coolant pump/valve requests from `ECU-EN-HEAT`/`ECU-EN-COOLP` against `ECU-EN-TSUP` thermal setpoints, supervises channel current and temperature, and isolates tripped or thermally derated channels while preserving the independent safety-island supply.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    WAKE["Authenticated wake source"]
    THERM["Thermal demand from HPC-CENTRAL and ECU-EN-TSUP"]
    EFB["eFuse current and temperature feedback"]
    ISL["Safety-island watchdog and rail veto"]
  end
  subgraph SWC["SWC-ZFR-THERM-PWR CP ASIL-D power partition"]
    SEQ["Wake and rail sequencer"]
    ARB["Heat-pump and coolant arbiter"]
    CUR["Current and thermal supervisor"]
    ISO["Channel isolation latch"]
    DER["Thermal derate controller"]
    SUP["Safety-island supply guard"]
  end
  subgraph OUT["Downstream ports"]
    RAIL["Switched ZONE-FR-LOAD and ZONE-FR-PWR rails"]
    HP["Heat-pump and coolant command gateway"]
    STATUS["eFuseStatus and thermal status"]
    DEM["Dem events"]
  end
  WAKE --> SEQ
  THERM --> ARB
  EFB --> CUR
  SEQ --> SUP
  SUP -->|"Safety rail"| RAIL
  SEQ --> ISO
  ARB --> DER
  CUR -->|Overcurrent| ISO
  DER -->|"Thermal limit"| ISO
  ISO -->|"Consumer rails"| RAIL
  ARB --> HP
  ISO --> STATUS
  CUR --> DEM
```

*Diagram basis:* `REQ-ZFR-FR-003`, `REQ-ZFR-ENV-003`, `REQ-ZFR-ENV-004`, [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §8.

#### 6.2.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive wake event, heat-pump demand or eFuse current sample"] --> N1{Wake source authenticated and standstill or park conditions valid}
  N1 -->|No| SAFE["Fail-safe: Latch offending consumer channel off and keep safety-island supply active"]
  N1 -->|Yes| N2{Channel current and temperature within calibrated trip curve}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Thermal budget permits heat-pump and coolant demand}
  N3 -->|No| HOLD["Hold last safe state; inhibit heat-pump compressor and non-safety comfort loads"]
  N3 -->|Yes| ACT["Execute staged eFuse rail enable and thermal actuator command"]
  SAFE --> DEM["Report Dem DFC `B11E0-13` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Overcurrent, overtemperature or safety-island veto latches only the affected consumer channel off, sheds heat-pump/comfort load and never removes safety-island supply (`REQ-ZFR-FR-003`, `REQ-ZFR-ENV-004`).

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant PEPS as "ECU-BD-PEPS or BCM wake"
  participant PWR as "SWC-ZFR-THERM-PWR"
  participant EFU as "Smart power switch array"
  participant TSUP as "ECU-EN-TSUP thermal arbitration"
  participant HP as "ECU-EN-HEAT and ECU-EN-COOLP"
  participant ISL as "Safety island"
  participant DEM as "Dem"
  PEPS->PWR: Authenticated wake source and attribution
  PWR->ISL: Request safety-rail enable confirmation
  ISL-->>PWR: Safety-island supply and watchdog active
  PWR->EFU: Stage ZONE-FR-LOAD then ZONE-FR-PWR enable
  TSUP->PWR: Heat-pump and coolant thermal setpoint
  PWR->HP: Gated compressor and pump command
  alt Overcurrent or overtemperature detected
  EFU->PWR: Trip status and current snapshot
  PWR->DEM: Report eFuse trip DFC and freeze-frame
  PWR->EFU: Latch consumer channel off, retain safety rail
  else Channel healthy
  PWR->ISL: Supervision heartbeat OK
  end
```

*Sequence basis:* `UC-ZFR-001`, `UC-ZFR-003`, `UC-ZFR-008`.

#### 6.2.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> STANDBY: PMIC powered and safety rail stable
  STANDBY --> ACTIVE: Authenticated wake and rail sequence complete
  ACTIVE --> DERATED: Board temperature threshold crossed
  ACTIVE --> TRIPPED: eFuse overcurrent or short circuit
  DERATED --> ACTIVE: Thermal recovery and confirmed setpoint
  TRIPPED --> STANDBY: Fault cleared and channel re-enable authorized
  ACTIVE --> SLEEP: Sleep timer expiry and no active demand
  SLEEP --> STANDBY: Authenticated wake or TC10 wake
```

| Aspect | Specification |
|---|---|
| Inputs | Authenticated wake source; `ThermalDemand` from `ECU-EN-TSUP` / `HPC-CENTRAL`; eFuse current/temperature/voltage ADC feedback; safety-island watchdog and hardware veto |
| Outputs | `ZONE-FR-LOAD` and `ZONE-FR-PWR` switched rails; gated `ECU-EN-HEAT` / `ECU-EN-COOLP` commands; `eFuseStatus` and thermal derate SOME/IP events; Dem events |
| Scheduling / WCET | 5 ms current-sense cyclic runnable *(illustrative)*; hardware comparator trip path independent of CPU; WCET <= 1 ms *(illustrative)* |
| Calibration *(illustrative)* | `RailSequencingMs`, `OvercurrentTripUs`, `ThermalDerateStartDegC`, `ThermalShedDegC`, `QuiescentSleepTimerMs` *(all illustrative; to be measured on selected smart switch)* |
| Failure modes | eFuse short circuit, channel overtemperature, stuck-high switch, safety-island supply fault, corrupted thermal setpoint, inrush brownout |
| Safe state | Latch tripped consumer channel off; shed heat-pump/comfort loads; retain safety-island rail and class-A TSN forwarding |
| DTC / UDS *(illustrative OEM-specific mapping)* | `B11E0-13` (eFuse overcurrent/open load), `B12A4-2F` (heat-pump plausibility), `U10A2-87` (coolant-pump comms); `0x22` DID `0xF1A1` eFuse channel state, `0x2E` calibration write gated by `0x29` Authentication, `0x31` RID eFuse self-test *(illustrative)* |
