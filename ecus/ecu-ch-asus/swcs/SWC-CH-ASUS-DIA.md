# SWC-CH-ASUS-DIA

**Parent ECU:** `ECU-CH-ASUS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-asus.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-asus.md).

### 6.4 `SWC-CH-ASUS-DIA` — Safety Gate, E2E, Diagnostics and Calibration

**Purpose:** monitor MPU partition health, verify E2E P05 + SecOC and VDC heartbeat, enforce dual-inverted valve/compressor enable, drive the passive-safe valve default, and terminate UDS/DoIP, Dem/FiM and signed calibration.

```mermaid
flowchart LR
  HEIGHT["HEIGHT state"] --> CHK["Independent plausibility and envelope checks"]
  VALVE["VALVE raw request"] --> CHK
  SUPPLY["SUPPLY rail and thermal state"] --> CHK
  E2E["E2E P05 and SecOC status"] --> CHK
  WDG["WdgM and MPU partition status"] --> CHK
  CHK --> DEC{"All safety gates pass"}
  DEC -->|"YES"| DUAL["Dual inverted enable words"]
  DEC -->|"NO"| SAFE["Close all valves and stop compressor"]
  DUAL --> DRV["Guarded valve and compressor PWM"]
  SAFE --> WARN["Telltale and Dem freeze frame"]
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester
  participant GW as DoIP gateway
  participant DIA as SWC CH ASUS DIA
  participant MON as Independent monitor
  participant NVM as NvM and HSM
  TST->>GW: UDS 0x22 read RXSWIN and height coding
  GW->>DIA: Routed UDS request
  DIA->>NVM: Read signed RXSWIN DID
  DIA-->>TST: Positive response
  TST->>DIA: UDS 0x2E write height offset dataset
  DIA->>MON: Query levelling active and standstill
  MON-->>DIA: Inactive standstill and no VDC envelope conflict
  DIA->>NVM: Verify HSM signature and variant binding
  alt Signature valid and safing satisfied
    DIA->>NVM: Commit signed height offset slot
    DIA-->>TST: 0x2E positive response
  else Signature invalid or levelling active
    DIA-->>TST: NRC 0x33 or 0x22
    DIA->>MON: Log integrity event
  end
  TST->>DIA: UDS 0x31 valve self test
  DIA->>MON: Guarded standstill valve test
  MON-->>DIA: Current feedback pass or abort
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | CAN FD PDUs from `VDC`, central chassis platform, `IMU`, `LOAD` | AUTOSAR PDU, little-endian | E2E P05 + SecOC MAC/freshness | 5–50 ms *(illustrative / `[R25]`)* |
| In | UDS `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` | ISO 14229-1 | `0x27`/`0x29` auth + safing interlock | Event |
| Out | `CH_ASUS_Enable`, `CH_ASUS_EnableInv`, `CH_ASUS_SafeState` | 0xA55A / 0x5AA5, enum | Dual-inverted storage + hardware monitor | 50 ms *(illustrative)* |
| Out | `CH_ASUS_ValveCmd`, `CH_ASUS_Compressor`, `CH_RXSWIN`, `CH_Dem_EventReq` | duty %, bool, string, event | E2E P05 + Dem / gateway | 50 ms / event |

**Scheduling & calibration:** `Task_Mon` 50 ms *(illustrative)*, WCET 0.7 ms *(illustrative)*; VDC envelope heartbeat 5 ms *(sourced `[R25]` for platform command cycle)*; OTA activation blocked while levelling active (`REQ-ASUS-SEC-004`).

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| VDC or coordinator heartbeat loss | E2E MaxDeltaCounter and timeout | Passive-safe hold, close valves, compressor off | `U0121`, `U0293` *(illustrative)* |
| MPU partition / WdgM fault | MPU violation and WdgM | Reset partition, valve-closed hardware default | `B1342` *(illustrative)* |
| Unsigned height calibration | HSM signature at boot | Inhibit levelling, passive-safe hold | `U0300`, NRC `0x33` / `0x22` |

---

## 7. Operating Modes and End-to-End Fault Injection

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> HOLD: Self test height plausibility and E2E healthy
  INIT --> SAFE_PASSIVE: Fatal self test or MPU fault
  HOLD --> LEVELLING: Height error above deadband and envelope valid
  LEVELLING --> AERO_HEIGHT: Speed dependent height mode active
  AERO_HEIGHT --> LEVELLING: Speed below threshold
  LEVELLING --> HOLD: Target height reached
  AERO_HEIGHT --> HOLD: Target height reached
  LEVELLING --> ENVELOPE_CLIP: VDC stability envelope restricts actuation
  ENVELOPE_CLIP --> HOLD: Clipped demand resolved
  HOLD --> DEGRADED: LIN sensor or compressor fault
  LEVELLING --> DEGRADED: Valve current or supply fault
  DEGRADED --> HOLD: Fault debounced and passive safe hold entered
  DEGRADED --> SAFE_PASSIVE: Second independent fault or heartbeat loss
  SAFE_PASSIVE --> SERVICE: Fault latched and workshop repair
  SERVICE --> INIT: Authenticated repair and ignition cycle
```

```mermaid
sequenceDiagram
  autonumber
  participant VDC as ECU CH VDC
  participant HEIGHT as SWC CH ASUS HEIGHT
  participant VALVE as SWC CH ASUS VALVE
  participant SUPPLY as SWC CH ASUS SUPPLY
  participant DIA as SWC CH ASUS DIA
  participant VB as Valve block and compressor
  VDC->>DIA: 5 ms E2E P05 stability and speed envelope
  DIA->>HEIGHT: Validated envelope and height command
  HEIGHT->>VALVE: Corner height error and load estimate
  SUPPLY->>VALVE: Rail and compressor thermal state nominal
  VALVE->>DIA: Raw inlet valve and compressor request
  DIA->>VB: Dual inverted enable plus guarded PWM
  Note over VDC,VB: Inject VDC heartbeat loss and compressor over temperature
  DIA-->>HEIGHT: E2E timeout on VDC envelope PDU
  SUPPLY-->>VALVE: Compressor thermal derate active
  VALVE->>DIA: Raw request withdrawn
  DIA->>VB: Clear enable words close all valves stop compressor
  DIA-->>VDC: Passive safe hold and Dem freeze frame
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`ASUS_ValveGate`):** ports `RawValveReq[4]`, `RawCompReq`, `HeightState`, `SupplyState`, `E2EStatus`, `EnvelopeStatus`; runnable `RE_AsusValveGate_50ms`; internal data `uint16 enable_word`, `uint16 enable_inv_word`, `uint16 dem_bitmask`; return codes `ASUS_OK (0)`, `ASUS_NOT_OK (1)`, `ASUS_HOLD (2)`; error handling = clear both enable words, close valves, stop compressor, report Dem event.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, static allocation, bounded valve loop and dual-inverted passive-safe storage:

```c
#include "E2E.h"
#include "Dem.h"
#include "Asus_Types.h"

#define ASUS_NUM_VALVES      (4U)
#define ASUS_ENABLE_MAGIC    (0xA55AU)
#define ASUS_ENABLE_INVERSE  (0x5AA5U)
#define ASUS_OK              (0U)
#define ASUS_NOT_OK          (1U)
#define ASUS_HOLD            (2U)

static uint16 Asus_EnableWord;
static uint16 Asus_EnableInvWord;

static void Asus_EnterPassiveHold(void)
{
    uint8 idx;
    Asus_EnableWord = 0U;
    Asus_EnableInvWord = 0xFFFFU;
    for (idx = 0U; idx < ASUS_NUM_VALVES; ++idx) {
        /* Hardware default de-energised closes each air-spring valve */
    }
}

uint8 Asus_ValveGate_50ms(const Asus_RawReqType *req,
                          uint16 height_state,
                          uint16 supply_state,
                          uint16 envelope_status,
                          uint16 e2e_status)
{
    uint8 idx;

    if ((req == NULL_PTR) || (e2e_status != E2E_OK) ||
        (envelope_status != ASUS_ENVELOPE_OK)) {
        Asus_EnterPassiveHold();
        Dem_ReportErrorStatus(DEM_EVENT_ASUS_E2E, DEM_EVENT_STATUS_FAILED);
        return ASUS_NOT_OK;
    }
    if ((height_state != ASUS_HEIGHT_OK) || (supply_state != ASUS_SUPPLY_OK)) {
        Asus_EnterPassiveHold();
        Dem_ReportErrorStatus(DEM_EVENT_ASUS_PLAUS, DEM_EVENT_STATUS_FAILED);
        return ASUS_HOLD;
    }
    for (idx = 0U; idx < ASUS_NUM_VALVES; ++idx) {
        if (req->ValveOpenMs[idx] > ASUS_VALVE_MAX_MS) {
            Asus_EnterPassiveHold();
            Dem_ReportErrorStatus(DEM_EVENT_ASUS_VALVE, DEM_EVENT_STATUS_FAILED);
            return ASUS_NOT_OK;
        }
    }
    Asus_EnableWord = ASUS_ENABLE_MAGIC;
    Asus_EnableInvWord = ASUS_ENABLE_INVERSE;
    return ASUS_OK;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **ASIL-B is an open HARA item, not a settled classification (D2 `G6`).** A 48 V active-chassis actuator family produces up to 1,400 Nm roll torque and is subject to UN R79 Annex 4 Auxiliary Steering Equipment failure tests at 100 m radius / 80 km/h; `ECU-CH-ASUS` is a pneumatic ride-height function, but its authority envelope still needs OEM HARA re-derivation ([D2 web evidence §4 G6](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26; [UN R79 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26). `B(B)+QM(B)` or `A(B)+A(B)` decomposition credit requires proven independence and dependent-failure analysis ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26).
- **Production active chassis is central coordinator plus axle-local 48 V controllers, not isolated ZCU boxes.** Public 48 V active-suspension evidence gives a 5 ms command cycle, 12 V Terminal 30 networking, 48 V Terminal 40 power and ~2.0 kW brief motor peaks; the 12 V / 48 V shared-eFuse common-cause risk is D2 gap `G13` ([D2 web evidence §1.4 `[R25]`](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). Do not attribute active-roll torque figures to `ECU-CH-ASUS` pneumatic levelling.
- **ZCU hosting requires freedom-from-interference evidence (D2 `G4`).** ISO 26262-9:2018 Clause 6 defaults to inheriting the highest ASIL when coexistence is unproven, and ISO 26262-6:2018 7.4.9 requires MPU-equivalent hardware support plus integration evidence for higher-ASIL partitioning; passive-safe valve-closed hardware default is essential.
- **E2E is detection-only and LIN is not an E2E-protected safety bus.** CAN FD VDC/coordinator PDUs need AUTOSAR E2E P05 + consumer timeout and MaxDeltaCounter supervision, while LIN height frames need explicit timeout, range and plausibility checks ([AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26).
- **The 50 ms ride-height cycle and 50 ms safe-state reaction are assumptions**; only the 5 ms active-chassis command cycle is sourced from `[R25]`. Per-goal FTTI must be HARA- and HIL-derived (D2 `G11`).

## References

1. UN Regulation No. 79, Steering equipment (2025/3, incl. Annex 4 Auxiliary Steering Equipment failure conditions) — [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) — accessed 2026-12-26.
2. ISO 26262-9:2018 — ASIL decomposition Table 1, coexistence Clause 6, dependent failures Clause 7 — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
3. ISO 26262-6:2018 — Software-level development, 7.4.8–7.4.9 partitioning and freedom from interference — [ISO 26262-6:2018 PDF mirror](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf) — accessed 2026-12-26.
4. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — [iso.org](https://www.iso.org/standard/77490.html) — accessed 2026-12-26.
5. AUTOSAR FO R24-11 — E2E Protocol Specification (Profile 4 / Profile 5) — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf); AUTOSAR FO Security Overview — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) — accessed 2026-12-26.
6. NHTSA 48 V active suspension technical service bulletin (5 ms control signals, 12 V Terminal 30 / 48 V Terminal 40 split, ~2.0 kW peak motor) — [static.nhtsa.gov PDF](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf) — accessed 2026-12-26.
7. ISO/SAE 21434:2021 — [iso.org](https://www.iso.org/standard/70918.html); UN R10 EMC and UN R155 / UN R156 — [unece.org vehicle regulations](https://unece.org/transport/vehicle-regulations) — accessed 2026-12-26.
8. Repository baselines and D2 evidence — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA re-derivation for active-chassis ASIL classification (`G6`), item-level `SG-CH-05`, per-goal FTTI / FDTI / FRTI and MPU FFI evidence (`G4`) are not public: ASIL-B, 50 ms control and safe-state timing are *(illustrative)* / *(assumption)*.
- All DTC hex codes (`C1C00`–`C1C04`, `B1342`, `U0121`, `U0293`, `U0300`), E2E Data IDs, SecOC freshness values, height deadband, valve open-time map, compressor thermal curve and power budgets are *(illustrative)* / *(assumption)*.
- 12 V / 48 V shared-eFuse and DC/DC common-cause analysis (`G13`), central chassis platform authority split with `ECU-CH-ARS` / `SCM` / `CDC` and ZCU-RL/RR hosting boundaries require D2 system-level integration agreement.
