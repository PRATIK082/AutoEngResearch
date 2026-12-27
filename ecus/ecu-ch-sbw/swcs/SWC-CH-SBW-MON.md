# SWC-CH-SBW-MON

**Parent ECU:** `ECU-CH-SBW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-sbw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-sbw.md).

### 6.3 `SWC-CH-SBW-MON` — Safety Monitor and `ECU-CH-EPS` Fallback Gate

**Purpose:** run an independent monitor path that verifies `DEM` demand plausibility, `CTRL` angle agreement and yaw-rate feedback, E2E/SecOC status, watchdog, supply/energy reserve and winding current feedback; gate each bridge with dual-inverted per-channel enable words; isolate a single faulty channel within FTTI; and on dual or common-cause loss arbitrate fallback to `ECU-CH-EPS` on `SAFETY-ISLAND` (clutched backup column) or the UN R79 5.3.3 energy-reserve minimum-risk stop. This SWC is the primary technical-safety mechanism for `SG-CH-SBW-01` / `SG-CH-SBW-02`.

```mermaid
flowchart LR
  DEM["DEM demand state"] --> CHK["Independent plausibility checks"]
  CTRL["CTRL raw duty A and B"] --> CHK
  DIA["DIA E2E SecOC supply and energy status"] --> CHK
  RES["Dual resolver and current feedback"] --> CHK
  WDG["WdgM alive supervision"] --> CHK
  CHK --> DEC{"All ASIL D gates pass"}
  DEC -->|"YES"| DUAL["Dual inverted enable A and B magic words"]
  DEC -->|"NO"| SINGLE{"Only channel A or B faulty"}
  SINGLE -->|"YES"| ISO["Clear faulty enable retain healthy bridge"]
  SINGLE -->|"NO"| FB{"Backup column and ECU CH EPS ready"}
  FB -->|"YES"| EPS["Handover to ECU CH EPS on SAFETY ISLAND"]
  FB -->|"NO"| RESERVE["Clear both enables energy reserve and red warning"]
  DUAL --> DRV["Guarded PWM outputs A and B"]
  ISO --> DRV
  EPS --> WARN["Red warning and EDR snapshot"]
  RESERVE --> WARN
```

```mermaid
flowchart TD
  TOP["5 ms monitor runnable"] --> E2E{"E2E CRC counter and Data ID OK"}
  E2E -->|"NO"| FAIL["Set dual channel safe state"]
  E2E -->|"YES"| WDG{"WdgM and lockstep OK"}
  WDG -->|"NO"| FAIL
  WDG -->|"YES"| DEMOK{"Dual hand demand plausible"}
  DEMOK -->|"NO"| FAIL
  DEMOK -->|"YES"| RESOK{"Resolver A and B agree"}
  RESOK -->|"NO"| CHISO{"Single resolver fault confirmed"}
  CHISO -->|"YES"| ONE["Clear faulty bridge enable keep other bridge"]
  CHISO -->|"NO"| FAIL
  RESOK -->|"YES"| CUR{"Phase current in expected window"}
  CUR -->|"NO"| CHISO
  CUR -->|"YES"| YAW{"Steering direction reduces yaw error"}
  YAW -->|"NO"| FAIL
  YAW -->|"YES"| PWR{"Dual supply and energy reserve OK"}
  PWR -->|"NO"| ENRES["Energy management warning and reserve mode"]
  PWR -->|"YES"| PASS["Write EnableA 0xA55A InvA 0x5AA5 EnableB 0x5A5A InvB 0xA5A5"]
  ONE --> PASS
  ENRES --> PASS
  FAIL --> CLEAR["Clear all enable words and request fallback decision"]
  PASS --> OUT["Release guarded PWM per healthy channel"]
  CLEAR --> DEM["Dem event red warning lamp and EDR snapshot"]
```

```mermaid
sequenceDiagram
  autonumber
  participant SENS as Resolvers and E2E
  participant DEM as SWC CH SBW DEM
  participant CTRL as SWC CH SBW CTRL
  participant MON as SWC CH SBW MON
  participant DIA as SWC CH SBW DIA
  participant EPS as ECU CH EPS on SAFETY ISLAND
  participant DRV as Dual inverter bridges
  DEM->>MON: Dual demand state
  CTRL->>MON: Raw duty A and B with angle agreement OK
  SENS->>DIA: E2E protected PDUs and resolver diagnostics
  DIA->>MON: E2E SecOC supply and energy reserve status
  MON->>MON: Independent yaw direction and angle plausibility check
  MON->>DRV: Dual inverted enables A and B plus guarded PWM
  DRV-->>MON: Phase current feedback
  Note over SENS,DRV: Inject common cause channel A and B supply loss
  DIA->>MON: Supply A FAIL and Supply B FAIL
  MON->>DRV: Clear all enable words de energise both bridges
  MON->>EPS: Query EPS_Fallback_Ready and request clutch engagement
  EPS-->>MON: Backup column ready within 20 ms illustrative
  MON->>EPS: Grant lateral control authority and engage clutch
  MON->>DIA: Request red warning Dem C0490 and EDR snapshot
  Note over MON,EPS: If no backup column fitted enter UN R79 energy reserve minimum risk stop
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ARMED: Power on self test E2E healthy and zero learn pass
  INIT --> SAFE_RESERVE: Self test failure
  ARMED --> DUAL_GATED: Both channel enable words valid
  ARMED --> SINGLE_GATED: One channel isolated after fault
  DUAL_GATED --> SINGLE_GATED: Single channel angle or current fault within FTTI
  SINGLE_GATED --> DUAL_GATED: Fault cleared and diagnostic reset pass
  SINGLE_GATED --> EPS_HANDOVER: Second independent fault and backup column ready
  DUAL_GATED --> SAFE_RESERVE: Common cause bus supply or monitor fault
  EPS_HANDOVER --> MIN_RISK: Minimum risk stop completed
  SAFE_RESERVE --> MIN_RISK: UN R79 energy reserve exhausted
  SAFE_RESERVE --> INIT: Authenticated repair and ignition cycle
  MIN_RISK --> SERVICE: Workshop repair
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `SBW_RawDutyA/B`, `SBW_AngleAgreement` | duty %, bool | Internal VFB from `CTRL` | 2–5 ms *(illustrative)* |
| In | `SBW_DemandState`, `CH_E2E_Status`, `CH_SecOC_Status`, `SBW_ReserveState` | bitfields, enum | From `DEM` / `DIA` / HW | 5 ms *(illustrative)* |
| In | `SBW_ResolverA/B`, `SBW_PhaseCurrentA/B`, `WdgM_Mode` | deg, A, enum | Dual SENT/resolver + ADC / WdgM | 2–5 ms *(illustrative)* |
| Out | `SBW_EnableA`, `SBW_EnableInvA`, `SBW_EnableB`, `SBW_EnableInvB` | 0xA55A / 0x5AA5 / 0x5A5A / 0xA5A5 | Dual-inverted storage + hardware monitor | 2–5 ms *(illustrative)* |
| Out | `SBW_FallbackReq`, `EPS_Fallback_Ready`, `SBW_WarningLamp`, `SBW_SafeState` | bool, bool, enum, enum | To `ECU-CH-EPS`, DIA / EDR | Event / 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Mon` 5 ms on independent monitor path *(illustrative)*, WCET 0.9 ms *(illustrative)*; watchdog alive/timeout window 10–20 ms *(illustrative)*; resolver divergence threshold and debounce *(illustrative)*; phase-current window *(illustrative)*; fallback handshake timeout 20 ms *(illustrative)*; red/yellow warning lamp activation obeying UN R79 5.4.2.1.1–5.4.2.1.4 and start-up bulb check per 5.4.2.1.4 ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26).

**Failure modes and DTC / UDS** *(hex codes illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Monitor core / lockstep mismatch | Hardware lockstep and WdgM | Hardware reset, all bridges de-energised, fallback or energy reserve | `B1342` ECU internal fault |
| Dual resolver divergence or common-cause E2E/SecOC failure | Independent comparison / CRC MAC fail | Clear all enables, handover to `ECU-CH-EPS` or UN R79 reserve, red warning | `C0480`, `U0100`, `U1A00` *(illustrative)* |
| Both supply eFuses or energy storage fail | Dual rail supervision | No immediate angle change, energy-reserve warning, minimum-risk stop | `C0490` *(illustrative)*, `0x19` |
| Fallback handshake timeout to `ECU-CH-EPS` | `EPS_Fallback_Ready` heartbeat loss | Do not release brake/steer conflict; execute minimum-risk stop with `ECU-CH-ESC` | `U0121`, `C0491` *(illustrative)* |
