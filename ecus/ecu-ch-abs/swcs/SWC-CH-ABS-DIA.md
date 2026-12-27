# SWC-CH-ABS-DIA

**Parent ECU:** `ECU-CH-ABS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-abs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-abs.md).

### 6.4 `SWC-CH-ABS-DIA` — Safety Gate, E2E, Diagnostics and Calibration

**Purpose:** execute an independent monitor runnable on the lockstep/monitor core, verify E2E/SecOC and supply health, write dual-inverted enable words before guarded PWM release, drive the mandated yellow warning, and terminate UDS/DoIP, Dem/FiM, NvM coding and RXSWIN reporting.

```mermaid
flowchart LR
  WSS["WSS sensor state"] --> CHK["Independent plausibility checks"]
  SLIP["SLIP slip and mu"] --> CHK
  MOD["MOD raw valve and pump request"] --> CHK
  E2E["E2E P04 P05 and SecOC status"] --> CHK
  WDG["WdgM and lockstep status"] --> CHK
  CUR["Valve and pump current feedback"] --> CHK
  CHK --> DEC{"All ASIL D gates pass"}
  DEC -->|"YES"| DUAL["Dual inverted enable words 0xA55A and 0x5AA5"]
  DEC -->|"NO"| SAFE["Clear both enable words and de energise valves"]
  DUAL --> DRV["Guarded PWM output enable"]
  SAFE --> FALL["Passive hydraulic service braking retained"]
  SAFE --> WARN["Yellow ABS warning and Dem freeze frame"]
  FALL --> DRV
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester
  participant GW as DoIP gateway
  participant DIA as SWC CH ABS DIA
  participant MON as Independent monitor core
  participant NVM as NvM and HSM
  TST->>GW: UDS 0x22 read RXSWIN and calibration signature
  GW->>DIA: Routed UDS request
  DIA->>NVM: Read signed RXSWIN DID
  DIA-->>TST: Positive response
  TST->>DIA: UDS 0x2E write coding dataset
  DIA->>MON: Query ABS_ACTIVE and standstill
  MON-->>DIA: No active modulation and standstill confirmed
  DIA->>NVM: Verify HSM signature and variant binding
  alt Signature valid and safing satisfied
    DIA->>NVM: Commit signed variant coding slot
    DIA-->>TST: 0x2E positive response
  else Signature invalid or ABS active
    DIA-->>TST: NRC 0x33 securityAccessDenied or 0x22 conditionsNotCorrect
    DIA->>MON: Log security event to EDR snapshot
  end
  TST->>DIA: UDS 0x31 valve self test
  DIA->>MON: Request guarded isolated valve test
  MON-->>DIA: Current feedback pass or abort
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | CAN FD PDUs from `WSS`, `IMU`, `PED`, `VCU`, `VDC` | AUTOSAR PDU, little-endian | E2E P04/P05 + SecOC MAC/freshness | 2–10 ms *(illustrative)* |
| In | UDS `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` | ISO 14229-1 | `0x27`/`0x29` auth + safing interlock | Event |
| Out | `CH_ABS_Enable`, `CH_ABS_EnableInv`, `CH_ABS_PWM_1..8` | 0xA55A / 0x5AA5, duty % | Dual-inverted storage + hardware monitor | 2–5 ms *(illustrative)* |
| Out | `CH_ABS_WarningLamp`, `CH_ABS_SafeState`, `CH_Dem_EventReq`, `CH_RXSWIN` | bool, enum, event, string | To `MON`, `ECU-SY-EDR`, gateway | Event / on request |

**Scheduling & calibration:** `Task_Mon` 5 ms on monitor core *(illustrative)*, WCET 0.9 ms *(illustrative)*; watchdog alive/timeout 10–20 ms *(illustrative)*; E2E MaxDeltaCounter per PDU *(illustrative, bound to bus cycle)*; yellow warning obeys UN R13-H Annex 6 §4.1 and is never defeated by a manual switch (§4.4).

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Monitor core / lockstep mismatch | Hardware lockstep and WdgM | Reset, valves de-energised, passive hydraulic braking, yellow warning | `B1342` ECU internal fault |
| E2E CRC/counter or SecOC failure | AUTOSAR E2E / SecOC verdict | Discard PDU, degrade affected function, cancel external demand | `U0100`, `U0121`, `U1A00` *(illustrative)* |
| Unsigned coding / calibration | HSM signature at boot | Refuse modulation enable, passive braking | `U0300`, NRC `0x33` / `0x22` |

---

## 7. Operating Modes and End-to-End Fault Injection

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ARMED: Power on self test and sensor plausibility pass
  INIT --> DEGRADED: Self test failure
  ARMED --> BASE_BRAKE: Pedal demand above zero
  BASE_BRAKE --> FULL_CYCLING: Slip above ABS ceiling
  FULL_CYCLING --> BASE_BRAKE: Slip cleared
  FULL_CYCLING --> THERMAL_DERATE: Pump duty thermal limit reached
  THERMAL_DERATE --> FULL_CYCLING: Temperature recovered
  ARMED --> DEGRADED: Single wheel sensor fault confirmed
  DEGRADED --> BASE_BRAKE: Yellow warning on and reduced ABS retained
  DEGRADED --> SAFE_PASSIVE: Second independent fault or monitor mismatch
  FULL_CYCLING --> SAFE_PASSIVE: Monitor gate denied
  SAFE_PASSIVE --> SERVICE: Fault latched and workshop repair
  SERVICE --> INIT: Authenticated repair and ignition cycle
```

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant PED as ECU CH PED
  participant WSS as SWC CH ABS WSS
  participant SLIP as SWC CH ABS SLIP
  participant MOD as SWC CH ABS MOD
  participant DIA as SWC CH ABS DIA
  participant HYD as Hydraulic modulator
  DRV->>PED: Apply full brake pedal demand
  PED->>DIA: Dual demand E2E P05
  DIA->>WSS: Validated pedal and IMU status
  WSS->>SLIP: Four wheel omega and sensor state
  SLIP->>MOD: Slip lambda and reference speed
  MOD->>DIA: Raw valve and pump request
  DIA->>HYD: Dual inverted enable plus guarded PWM
  Note over WSS,HYD: Inject RR wheel speed open circuit plus IMU E2E CRC fault
  WSS->>DIA: Dem C0050 after calibrated debounce
  DIA->>MOD: E2E FAIL on IMU P04
  MOD->>DIA: Request safe state
  DIA->>HYD: Clear enable words and de energise valves within FTTI
  DIA-->>DRV: Yellow ABS warning lamp via cluster gateway
  HYD-->>DRV: Passive hydraulic braking at or above 5.15 m/s2
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`ABS_Mon_Gate`):** ports `RawValveReq[8]`, `SensorStateBitfield`, `E2EStatus`, `ValveCurrent[8]`; runnable `RE_AbsMonGate_5ms`; internal data `uint16 enable_word`, `uint16 enable_inv_word`, `uint16 dem_bitmask`; return codes `ABS_OK (0)`, `ABS_NOT_OK (1)`, `ABS_DEGRADED (2)`; error handling = clear both enable words, request Dem event, set safe-state flag; no dynamic allocation and all loops bounded by compile-time `ABS_NUM_VALVES`.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, static allocation, dual-inverted safety storage and E2E/Dem guards:

```c
#include "E2E.h"
#include "Dem.h"
#include "Abs_Types.h"

#define ABS_NUM_VALVES       (8U)
#define ABS_ENABLE_MAGIC     (0xA55AU)
#define ABS_ENABLE_INVERSE   (0x5AA5U)
#define ABS_OK               (0U)
#define ABS_NOT_OK           (1U)
#define ABS_DEGRADED         (2U)

static uint16 Abs_EnableWord;
static uint16 Abs_EnableInvWord;

static void Abs_ClearEnable(void)
{
    Abs_EnableWord = 0U;
    Abs_EnableInvWord = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Abs_MonGate_5ms(const Abs_RawReqType *req,
                      const uint16 sensor_state,
                      uint16 e2e_status,
                      const uint16 valve_current[ABS_NUM_VALVES])
{
    uint8 idx;
    uint8 ret = ABS_OK;

    if ((req == NULL_PTR) || (valve_current == NULL_PTR)) {
        Abs_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_ABS_B1342, DEM_EVENT_STATUS_FAILED);
        return ABS_NOT_OK;
    }
    if (e2e_status != E2E_OK) {
        Abs_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_ABS_E2E, DEM_EVENT_STATUS_FAILED);
        return ABS_NOT_OK;
    }
    if (sensor_state != ABS_SENSORS_OK) {
        Abs_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_ABS_SENSOR, DEM_EVENT_STATUS_FAILED);
        return ABS_DEGRADED;
    }
    for (idx = 0U; idx < ABS_NUM_VALVES; ++idx) {
        if ((req->ValveDuty[idx] > ABS_DUTY_MAX) ||
            (valve_current[idx] > ABS_CURRENT_MAX)) {
            ret = ABS_NOT_OK;
            break;
        }
    }
    if (ret == ABS_OK) {
        Abs_EnableWord = ABS_ENABLE_MAGIC;
        Abs_EnableInvWord = ABS_ENABLE_INVERSE;
    } else {
        Abs_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_ABS_VALVE, DEM_EVENT_STATUS_FAILED);
    }
    return ret;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **Annex 6 of UN R13-H 02 series is the authoritative ABS source, not Annex 4 or Annex 9.** Annex 6 §2.7 defines "full cycling" as repeated modulation excluding single-modulation stops, §5.2.1 sets epsilon >= 0.75, §4.1/§4.1.1 set the yellow warning and 10/15 km/h anomaly detection, §4.2 sets the single-electrical-failure 5.15 m/s² and `0.1 v + 0.0075 v²` floor, §4.3 requires UN R10 EMC, §4.4 prohibits a manual ABS disconnect, and §5.1 sets the energy-consumption sequence ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), [UNECE R013Hr4am6e](https://unece.org/sites/default/files/2025-07/R013Hr4am6e.pdf), accessed 2026-12-26).
- **ABS is a functional ID in a consolidated production module.** Production passenger cars collapse ABS/TCS/ESC/HSA into one electronic brake control module (`ECU-CH-EBCM`), so `ECU-CH-ABS` must be treated as a functional/vECU allocation with explicit `VAR-*` packaging traces rather than a guaranteed discrete metal box ([D2 web evidence §4 G1](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26).
- **ASIL-D numbers are item-level targets, not automatic decomposition credit.** ISO 26262-9:2018 Table 1 permits only `D(D)+QM(D)`, `C(D)+A(D)` or `B(D)+B(D)` and Clause 7 requires dependent-failure analysis for independence; lockstep, dual-rail and independent monitor credit require FMEDA and fault-injection evidence, not architecture diagrams alone ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26).
- **E2E is detection-only.** AUTOSAR E2E P04/P05 must be paired with consumer timeout and MaxDeltaCounter reactions; P04 adds a 12-byte header to 2–5 ms CAN FD frames, so P05 (3-byte header) is preferred for wheel-speed/pedal PDUs where the quantitative safety case permits ([AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; D2 gap `G9`).
- **A blanket 10–20 ms FTTI is an assumption.** FTTI must be derived per safety goal from HARA plus FDTI/FRTI allocation and HIL measurement (D2 gap `G11`); the sourced statutory brake-response bound is <= 0.6 s worst axle.

## References

1. UN Regulation No. 13-H, 02 series of amendments (EU 2026/502; Annex 6 ABS §§2.7, 4.1, 4.1.1, 4.2, 4.3, 4.4, 5.1, 5.2; Type-0 6.43 m/s², <= 0.6 s) — [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng) — accessed 2026-12-26.
2. UNECE E/ECE/324/Rev.2/Add.12H/Rev.4/Amend.5, UN R13-H 02 series (in force 12 June 2025) — [unece.org R013Hr4am6e.pdf](https://unece.org/sites/default/files/2025-07/R013Hr4am6e.pdf) — accessed 2026-12-26.
3. UN Regulation No. 13 Rev.9 (Annex 13 ABS categories 1/2/3 and full cycling for heavy vehicles) — [unece.org R013r9e.pdf](https://unece.org/sites/default/files/2024-03/R013r9e.pdf) — accessed 2026-12-26.
4. ISO 26262-5:2018 — Functional safety, Part 5: hardware-level development (PMHF, SPFM, LFM) — [iso.org](https://www.iso.org/standard/68387.html) — accessed 2026-12-26.
5. ISO 26262-9:2018 — Part 9: ASIL-oriented and safety-oriented analyses (Table 1 decomposition, Clause 6 coexistence, Clause 7 dependent failures) — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
6. AUTOSAR FO R24-11 — E2E Protocol Specification (Profile 4 and Profile 5 CRC polynomials, counters, Data ID, byte order) — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) — accessed 2026-12-26.
7. ISO/SAE 21434:2021 — Cybersecurity engineering — [iso.org](https://www.iso.org/standard/70918.html); UN R155 / UN R156 (SUMS, RXSWIN, safe-state update gating) — [unece.org vehicle regulations](https://unece.org/transport/vehicle-regulations) — accessed 2026-12-26.
8. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA, item-level safety goals and per-goal FTTI / FDTI / FRTI are not public: ASIL-D classification, 10–20 ms FTTI and any `B(D)+B(D)` independence claim are *(illustrative)* / *(assumption)* pending sign-off.
- All DTC hex families, E2E Data IDs, SecOC freshness values, calibration thresholds (slip lambda, wheel-acceleration trigger, sensor debounce, tyre-diameter mismatch, pump thermal derate above 105 C, low-speed inhibit) and power/current/memory figures are *(illustrative)* / *(assumption)*.
- Exact P04 vs P05 assignment per CAN FD PDU, DoIP gateway routing, `ECU-CH-EBCM` packaging merge trace boundaries and ADS request authority split with `ECU-CH-VDC` require D2 system-level integration agreement.
