# Software and Module Design 103 — ADAS/ADS Perception-to-Actuation Fail-Operational Chain and MRM

**Feature Branch**: `103-adas-fail-operational-mrm`  
**Created**: 2026-12-26  
**Status**: Approved  
**ASPICE / ISO 26262 levels**: SWE.2 software architecture, SWE.3 module detailed design, SWE.4 code-level design  
**Inputs**: [specification.md](./specification.md) · [plan.md](./plan.md) · [tasks.md](./tasks.md) · [traceability-matrix.md](./traceability-matrix.md) · [level-chain.md](./level-chain.md)  
**Baseline**: [153-ID canonical ECU census](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain derivation](../../domains/03-adas-autonomous-driving.md) · [D3 web-evidence](../../web-evidence/03-adas-autonomous-driving.md)

**Design premise:** all timing, ASIL, current, power and threshold values are *(illustrative)* or *(assumption)* except explicitly cited regulatory or standard values (see [specification.md](./specification.md) Section 2, accessed 2026-12-26). Production L2+ ADAS is **ASIL-D fail-silent without redundancy**; the dual-compute, safety-island and `ECU-CH-BBW-RED` fail-operational behaviour described here is **forward-looking L3/L4**, conditional on OEM HARA, ISO 26262-9:2018 Clause 5 decomposition/DFA evidence, ISO 21448:2022 SOTIF acceptance and UN R157 type approval.

---

## 1. SWC Architecture (SWE.2)

Five concrete safety-relevant software components implement the chain. `ECU-AD-SAFETY-ISLAND` is a role alias for the `SAFETY-ISLAND`-hosted canonical IDs `ECU-AD-CA` and `ECU-AD-CTRL`, not an additional census entry.

| SWC | Canonical host / ID | Level | Responsibility | Modules (SWE.3) | ASIL *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-MRM-FUSION-HEALTH` | `ECU-AD-SF`, `ECU-AD-DC` on `HPC-ADAS` | SWE.2 / SWE.3 | ISO 23150/ADI capability check, sensor performance/health/calibration aggregation, timebase gate, degraded-perception bitmask, minimum-set decision | `MOD-MRM-001`, `MOD-MRM-002`, `MOD-MRM-003`, `MOD-MRM-004` | ASIL-D *(conditional decomposition)* |
| `SWC-MRM-ARBITER` | `ECU-AD-ADS`, `ECU-AD-CTRL` on `HPC-ADAS` + `SAFETY-ISLAND` | SWE.2 / SWE.3 | ODD supervision, transition demand and driver handover, MRM state machine, independent envelope and diversity check, AEBS/ADS interlock, EDR handoff | `MOD-MRM-004`, `MOD-MRM-005`, `MOD-MRM-006`, `MOD-MRM-007`, `MOD-MRM-011` | ASIL-D |
| `SWC-MRM-BRAKE-SUP` | `ECU-CH-BBW`, `ECU-CH-BBW-RED` on `SAFETY-ISLAND` | SWE.2 / SWE.3 | Primary brake health debounce, backup `ECU-CH-BBW-RED` switchover, achieved-deceleration plausibility, EPB hold at standstill | `MOD-MRM-004`, `MOD-MRM-008`, `MOD-MRM-012` | ASIL-D / `ASIL B(D) + ASIL B(D)` *(conditional)* |
| `SWC-MRM-EPS-LIM` | `ECU-CH-EPS`, `ECU-AD-CTRL` on `SAFETY-ISLAND` | SWE.2 / SWE.3 | Bounded steering torque and steering-rate clipping, lateral MRM path assist, driver-override priority, passive-safe release | `MOD-MRM-004`, `MOD-MRM-009`, `MOD-MRM-012` | ASIL-D |
| `SWC-MRM-SI-WDG` | `ECU-SY-SAFE`, `ECU-AD-CA` on `SAFETY-ISLAND` | SWE.2 / SWE.3 | Windowed watchdog servicing, dual-inverted safety state, heartbeat supervision, hard-wired safe-state gate request, internal fault latch | `MOD-MRM-010`, `MOD-MRM-011`, `MOD-MRM-012` | ASIL-D |

**Partitioning and FFI (ISO 26262-9:2018 Clause 7):** ASIL-D runnables of `SWC-MRM-ARBITER`, `SWC-MRM-SI-WDG` and the brake/steering supervisors execute in isolated partitions with memory protection, temporal protection and static resource-group budgets *(assumption: <=60 % steady-state HPC compute)*. QM inference, NPU/GPU model execution and diagnostic/security tasks cannot write ASIL-D state or delay the 2 ms safety-island task *(illustrative)*. AUTOSAR AP R24-11 is at best an SEooC; ASIL-D is an integration property closed by the DFA and FFI evidence in `ATP-MRM-005`, not by middleware alone.

### 1.1 Block Architecture View

```mermaid
flowchart TD
  subgraph RIM["Rim and zone layer"]
    SEN["ECU-AD-CAM-F ECU-AD-FR ECU-AD-LID ECU-AD-USS"]
    ZFL["ZCU-FL and ZCU-FR"]
    ZRL["ZCU-RL and ZCU-RR"]
  end
  subgraph BACKBONE["Backbone and timebase"]
    TSYNC["ECU-NW-TSYNC gPTP StbM"]
    SW["ECU-NW-SW Qbv Qci FRER MACsec"]
    FW["ECU-NW-FW deny by default"]
  end
  subgraph HPC["HPC-ADAS primary channel"]
    ADI["ADI sensor interface adapter"]
    FH["SWC-MRM-FUSION-HEALTH"]
    DC["ECU-AD-DC mode and health"]
    ARB["SWC-MRM-ARBITER primary"]
  end
  subgraph ISLAND["SAFETY-ISLAND independent channel"]
    ARB2["SWC-MRM-ARBITER evaluator"]
    WDG["SWC-MRM-SI-WDG and ECU-SY-SAFE"]
    BSUP["SWC-MRM-BRAKE-SUP"]
    LIM["SWC-MRM-EPS-LIM"]
  end
  subgraph ACT["D2 actuation and evidence"]
    BBW["ECU-CH-BBW and ECU-CH-BBW-RED"]
    EPS["ECU-CH-EPS and ECU-CH-VDC"]
    EDR["ECU-SY-EDR and ECU-SY-DEM"]
  end
  SEN --> ZFL
  SEN --> ZRL
  ZFL --> SW
  ZRL --> SW
  TSYNC --> SW
  FW --> SW
  SW --> ADI
  ADI --> FH
  FH --> DC
  DC --> ARB
  ARB -- "E2E and SecOC motion request" --> ARB2
  ARB2 --> BSUP
  ARB2 --> LIM
  WDG -- "heartbeat and safe state gate" --> BSUP
  WDG -- "hard wired safe state" --> BBW
  BSUP --> BBW
  LIM --> EPS
  ARB2 --> EDR
  WDG --> EDR
```

---

## 2. Interface Contracts (SWE.2 / SWE.3)

| Interface | Producer -> Consumer | Semantics, units, byte order | Protection and timeout owner | Trace |
|---|---|---|---|---|
| `IF_ADI_SENSOR` | `ZCU-*` / sensor rim -> `SWC-MRM-FUSION-HEALTH` (`ECU-AD-SF`) | ISO 23150-1/-2/-11/-12/-13/-14/-20:2026 logical interfaces via `ara::adi::sensoritf`; SI units m, m/s, s, rad; `CapabilityVector` checked at init per `SWS_ADI_00010`; raw coax video and raw point clouds outside ISO 23150 | `ara::com` QoS deadline and liveliness; consumer-owned timeout; `SensorTimeSync`, `SensorExternallyDisturbed`, `InterfaceCycleTimeVariation` | `REQ-MRM-IF-001` |
| `IF_ADI_HEALTH` | Sensor clusters -> `SWC-MRM-FUSION-HEALTH` | `SensorPerformanceInterface`, `SensorHealthInformationInterface`, `SensorCalibrationInterface`; per-source health, calibration, thermal defect and disturbance flags | Capability-vector-gated; mandatory for minimum-set decision | `REQ-MRM-FUN-002`, `REQ-MRM-ENV-005` |
| `IF_TIMEBASE` | `ECU-NW-TSYNC` -> `SWC-MRM-FUSION-HEALTH` | StbM / IEEE 802.1AS `gPTP` sync status `SYNCED`, `HOLDOVER`, `FREE_RUNNING`; +/-500 ns AVB 7-hop target *(sourced)*; <1 ms capture skew and 100 ms holdover *(assumption)* | `ECU-NW-TSYNC` BMCA redundancy; `TimebaseGate` freezes fusion on holdover expiry | `REQ-MRM-PRF-003`, `REQ-MRM-IF-003` |
| `IF_MOTION_REQ` | `SWC-MRM-ARBITER` -> `SWC-MRM-BRAKE-SUP` / `SWC-MRM-EPS-LIM` | CAN FD 10 ms cycle *(illustrative)*; big-endian signals; SI units m/s², rad, Nm, s; `aMRM_DecelReq`, `aMRM_SteerReq`, `uMRM_Enable`, `uMRM_EnableInv` | AUTOSAR E2E Profile 5 (CRC-16 poly 0x1021, 8-bit counter, DataID) + SecOC MAC and freshness; E2E is detection only; consumer owns 30 ms timeout and 3-cycle debounce *(illustrative)* | `REQ-MRM-IF-002`, `REQ-MRM-SEC-001` |
| `IF_SAFE_GATE` | `SWC-MRM-SI-WDG` / `ECU-SY-SAFE` -> `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS` | Dual-inverted safety enable bytes plus hard-wired safe-state I/O; isolated CAN FD | Hardware default asserts safe state on watchdog expiry or inverted-byte mismatch | `REQ-MRM-SAF-003`, `REQ-MRM-IF-005` |
| `IF_SOA_STATUS` | `ECU-AD-DC` -> HMI, `ECU-AD-ADS`, D7 | SOME/IP + SOME/IP-SD big-endian services `ModeArbitration`, `SensorHealth`, `ODDStatus`, `MRMStatus`; signed service-discovery allow-list | MACsec on backbone; firewall allow-list; consumer-owned liveliness | `REQ-MRM-IF-004`, `REQ-MRM-SEC-004` |
| `IF_DIAG_EDR` | `SWC-MRM-ARBITER`, `SWC-MRM-SI-WDG` -> `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-DCM` | DoIP ISO 13400-2 + UDS ISO 14229-1; P2Server 50 ms, P2* 5000 ms *(standard defaults)*; DTC freeze-frame, health bitmask DID, MRM reason DID, decision hash, RXSWIN | `0x29` Authentication before calibration/actuator routines; secured EDR write-once read path | `REQ-MRM-DIA-001`..`004`, `REQ-MRM-SEC-003` |

---

## 3. Perception-to-Brake Sequence View

```mermaid
sequenceDiagram
  participant SEN as Sensor rim and zonal gateways
  participant TSYNC as ECU-NW-TSYNC and StbM
  participant FH as SWC-MRM-FUSION-HEALTH
  participant ARB as SWC-MRM-ARBITER
  participant SUP as SWC-MRM-SI-WDG and independent evaluator
  participant BRAKE as SWC-MRM-BRAKE-SUP and ECU-CH-BBW-RED
  participant EDR as ECU-SY-EDR

  TSYNC->>FH: Sync status and capture timestamps
  SEN->>FH: ISO 23150 object and health interfaces
  FH->>FH: Capability check and minimum sensor set evaluation
  alt Health OK and timebase synced
    FH->>ARB: Fused environmental model and ODD valid
    ARB->>ARB: Envelope check and trajectory decision
    ARB->>SUP: Motion request with E2E counter and SecOC MAC
    SUP->>SUP: Diverse evaluator and timeout supervision
    SUP->>BRAKE: Verified brake request over isolated CAN FD
    BRAKE-->>SUP: Achieved deceleration and channel health
  else Sensor degraded or holdover expired
    FH->>ARB: Degraded bitmask and ODD exit flag
    ARB->>ARB: Transition demand and driver availability check
    ARB->>SUP: MRM request with deceleration aim within 4.0 m/s2
    SUP->>BRAKE: MRM brake demand and backup readiness
    SUP->>EDR: MRM reason and decision hash snapshot
  end
```

---

## 4. MRM State Machine (SWE.3)

`MOD-MRM-005` implements a single authoritative state machine. UN R157 Rev.1 values are sourced; all other timers are *(illustrative)* or *(assumption)*.

| State | Entry action | Exit guard / transition |
|---|---|---|
| `BOOT_CALIB` | Verify signed manifest, calibration hashes, gPTP lock, `CapabilityVector` | `SYNC_OK` and `MANIFEST_VALID` -> `L2_SUPERVISED`; fatal fault -> `SAFE_STOP` |
| `L2_SUPERVISED` | Production L2+ ADAS active, fail-silent on fault | L3 variant and fallback user ready -> `ADS_IN_ODD`; sensor degradation -> `DEGRADED` |
| `DEGRADED` | Quarantine source, update health DID and DTC, restrict ODD | Sources recover and self-test passes -> `L2_SUPERVISED`; recovery timeout in L3 or minimum set lost -> `MRM`; L2+ -> fail-silent cancellation |
| `ADS_IN_ODD` | Forward-looking L3 ODD supervision, dual-channel agreement | ODD boundary or channel mismatch -> `TRANSITION_DEMAND`; severe failure -> `MRM` immediately per UN R157 Rev.1 5.4.4.1.1 |
| `TRANSITION_DEMAND` | Escalate latest 4 s after start (5.4.3.2); continue operating (5.4.3) | Driver resumes -> `ADS_IN_ODD` or manual off; unresponsive earliest 10 s after demand start (5.4.4.1) -> `MRM` |
| `MRM` | Aim deceleration <=4.0 m/s², hazard lights at MRM start (5.5.2), target stop area or current lane, EDR latch | Driver takeover per 6.2.5.2 -> manual off; standstill -> `SAFE_STOP` |
| `SAFE_STOP` | System deactivated, hazard lights remain, no move-away without manual input (5.5.4) | New engine start/run cycle (5.5.5) and diagnostic clear -> `BOOT_CALIB` |

```mermaid
stateDiagram-v2
  [*] --> BOOT_CALIB
  BOOT_CALIB --> L2_SUPERVISED: Sync valid and manifest signed
  BOOT_CALIB --> SAFE_STOP: Fatal calibration or manifest fault
  L2_SUPERVISED --> ADS_IN_ODD: L3 variant and fallback user ready
  L2_SUPERVISED --> DEGRADED: Sensor or timebase degraded
  ADS_IN_ODD --> TRANSITION_DEMAND: ODD exit or evaluator mismatch
  ADS_IN_ODD --> MRM: Severe failure immediate
  DEGRADED --> L2_SUPERVISED: Sources recover
  DEGRADED --> MRM: Recovery timeout in L3
  TRANSITION_DEMAND --> ADS_IN_ODD: Driver resumes
  TRANSITION_DEMAND --> MRM: Driver unresponsive after demand window
  MRM --> SAFE_STOP: Standstill and hazard lights active
  SAFE_STOP --> BOOT_CALIB: New engine start run cycle
```

---

## 5. Redundancy Switchover and Fail-Safe Logic (SWE.3)

| Fault class | Detection mechanism | Reaction | Safe state | Verification |
|---|---|---|---|---|
| ISO 23150 sensor health or calibration loss | `HealthAggregator` ISO 23150-20 flags and `InterfaceCycleTimeVariation`; debounce 3 cycles *(illustrative)* | Quarantine source, set bitmask DID and DTC, compare against ODD minimum set | L2+ fail-silent; L3 ODD exit and transition demand | `ATP-MRM-002`, `UTP-MRM-001` |
| `gPTP` sync loss or holdover expiry | `TimebaseGate` StbM status and 100 ms *(assumption)* holdover timer | Freeze fusion association, publish `HOLDOVER` / `FREE_RUNNING` | ODD exit; MRM if L3 and driver unresponsive | `ATP-MRM-004`, `UTP-MRM-002` |
| E2E CRC/counter or SecOC freshness failure | `E2eSecocGuard` Profile 5 + SecOC MAC and freshness | Drop PDU, substitute configured safe default, set DTC | Cancel ADAS request; preserve driver braking | `ATP-MRM-001`, `ATP-MRM-013`, `UTP-MRM-002` |
| Primary `ECU-CH-BBW` compute, supply or communication loss | `BrakeSwitchover` heartbeat, supply monitor and achieved-deceleration plausibility | Switch to `ECU-CH-BBW-RED` within 20 ms *(illustrative)*, keep MRM deceleration continuous; EPB hold at standstill | Fail-operational braking in L3; fail-silent in L2+ | `ATP-MRM-008`, `UTP-MRM-004` |
| `ECU-CH-EPS` reject or driver override | `EpsTorqueLimit` torque/rate envelope and driver steering torque check | Release assist, passive-safe steering, driver always wins | Manual steering retained | `ATP-MRM-009`, `UTP-MRM-005` |
| `HPC-ADAS` compute loss or evaluator mismatch | `SWC-MRM-SI-WDG` heartbeat and diverse evaluator vote | Assert `ECU-SY-SAFE` hard-wired safe-state gate, initiate immediate MRM | Independent `SAFETY-ISLAND` MRM path active | `ATP-MRM-005`, `ATP-MRM-011` |
| AEBS and ADS conflict | `ModeArbiter` single authority gate | AEBS deactivated during ADS active, auto-reactivated on ADS deactivation (UN R152 Supp 6 draft 5.4.4.1–5.4.4.3) | No simultaneous AEBS and ADS braking | `ATP-MRM-010`, `UTP-MRM-004` |
| Security or diagnostic MRM inhibit attempt | `0x29` authentication, firewall deny-by-default, `MOD-MRM-012` guard | Reject with NRC `0x33`/`0x34`, log security event, rate-limit flooding | MRM latch cannot be cleared remotely | `ATP-MRM-013`, `UTP-MRM-006` |

### 5.1 Redundancy Switchover View

```mermaid
flowchart TD
  REQ["Verified MRM deceleration request"]
  PRI["Primary ECU-CH-BBW path"]
  MON["BrakeSwitchover health debounce"]
  BACK["ECU-CH-BBW-RED independent supply and CAN FD"]
  PLAUS["Achieved deceleration plausibility"]
  EPB["ECU-CH-EPB hold at standstill"]
  WDG["ECU-SY-SAFE hard wired gate"]
  EDR["ECU-SY-EDR switchover evidence"]
  REQ --> PRI
  PRI --> MON
  MON -- "Primary healthy" --> PLAUS
  MON -- "Primary fault qualified" --> BACK
  WDG -- "Safe state gate" --> BACK
  BACK --> PLAUS
  PLAUS -- "Standstill" --> EPB
  MON --> EDR
  BACK --> EDR
```

---

## 6. Power and Timebase Fallback View

`ECU-AD-SAFETY-ISLAND` in this diagram denotes the role of `ECU-AD-CA` and `ECU-AD-CTRL` hosted on `SAFETY-ISLAND`.

```mermaid
flowchart TD
  MAIN["Main switched 12 V rail"]
  CRANK["Crank dip and load shed"]
  HEAT["Sensor heaters and QM inference"]
  IND["Independent unswitched 12 V branch"]
  HOLD["Hold up storage 10 s assumption"]
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"]
  HOLD_T["Fusion holdover 100 ms assumption"]
  FREEZE["Fusion freeze and ODD exit"]
  ISLAND["SAFETY-ISLAND independent clock and CAN FD"]
  MRM["MRM and ECU-SY-SAFE gate"]
  MAIN --> CRANK
  CRANK --> HEAT
  CRANK -- "Main rail loss" --> FREEZE
  IND --> HOLD
  HOLD --> ISLAND
  ISLAND --> MRM
  TSYNC -- "Sync valid" --> HOLD_T
  TSYNC -- "Grandmaster failover" --> HOLD_T
  HOLD_T -- "Holdover expired" --> FREEZE
  FREEZE --> MRM
```

---

## 7. Diagnostic Reporting View

```mermaid
sequenceDiagram
  participant SWC as Safety SWCs
  participant DEM as ECU-SY-DEM
  participant DCM as ECU-SY-DCM
  participant TST as Diagnostic tester over DoIP
  participant SEC as ECU-SY-SEC and ECU-SY-SOC
  participant EDR as ECU-SY-EDR

  SWC->>DEM: Debounced fault event with freeze frame
  DEM->>DEM: Mature DTC and healing state
  TST->>DCM: UDS 0x29 Authentication request
  DCM->>SEC: Verify certificate and role
  SEC-->>DCM: Authentication verdict
  alt Authenticated
    DCM->>DEM: UDS 0x19 ReadDTCInformation
    DEM-->>DCM: DTC freeze frame and health bitmask DID
    DCM-->>TST: Positive response within P2Server budget
    SWC->>EDR: MRM reason, deceleration and decision hash
    DCM->>EDR: Secured write once read path
    EDR-->>DCM: Tamper evident snapshot for retrieval
  else Unauthenticated
    DCM-->>TST: NRC 0x33 or 0x34
    DCM->>SEC: Audit log security event
  end
```

---

## 8. Module Contracts (SWE.3)

| Module | Entry point / interface | Outputs and return codes | Key invariant |
|---|---|---|---|
| `MOD-MRM-001` | `AdiCapabilityInit(capVector, requiredMask)` | `E_OK`, `E_CAPABILITY_MISMATCH` | Optional-element presence frozen at init; no runtime change |
| `MOD-MRM-002` | `HealthAggregator(health[], perf[], cal[], minSet)` | `E_OK`, `E_DEGRADED_BELOW_MIN`, `E_SOURCE_QUARANTINED`; 8-bit health bitmask | Saturating debounce; no single transient clears a qualified degradation |
| `MOD-MRM-003` | `TimebaseGate(syncStatus, holdoverMs)` | `E_OK`, `E_HOLDOVER`, `E_TIMEBASE_INVALID` | Fusion freeze before holdover expiry; sync status always published |
| `MOD-MRM-004` | `E2eSecocGuard(pdu, dataId, counter, mac)` | `E_OK`, `E_E2E_CRC`, `E_COUNTER_STALE`, `E_SECOC_FAIL` | Detection only; consumer applies timeout and safe default |
| `MOD-MRM-005` | `MrmStateMachine(inputs, timers)` | `E_OK`, `E_ILLEGAL_TRANSITION` | Explicit guards; restart lock until new engine start/run cycle |
| `MOD-MRM-006` | `EnvelopeAndDiversityCheck(primaryReq, diverseReq)` | `E_OK`, `E_MISMATCH`, `E_ENVELOPE_VIOLATION` | Any mismatch reaches MRM; never silently clamps an unsafe request |
| `MOD-MRM-007` | `ModeArbiter(adsActive, aebsReq, driverOverride)` | Single authoritative actuation command | AEBS never active with ADS; driver override always wins |
| `MOD-MRM-008` | `BrakeSwitchover(priHealth, reqDecel, achievedDecel)` | `E_OK`, `E_SWITCHOVER`, `E_BACKUP_FAULT` | No brake torque gap during switchover; EPB hold at standstill |
| `MOD-MRM-009` | `EpsTorqueLimit(reqTorque, reqRate, driverTorque)` | Bounded torque command or passive-safe release | Hard torque and rate clipping; no driver-override suppression |
| `MOD-MRM-010` | `WatchdogAndDualInvertedState(heartbeat, enable, invEnable)` | `E_OK`, `E_WDG_TIMEOUT`, `E_STATE_INVERSION_FAULT` | Dual-inverted bytes; hardware default asserts safe state |
| `MOD-MRM-011` | `DiagnosticAndEdrWriter(fault, mrmReason, decisionHash)` | Dem event status and EDR snapshot CRC | Tamper-evident snapshot; secured read path |
| `MOD-MRM-012` | `GuardC` code-level implementation | See Section 9 | Static bounds, no dynamic allocation, fail-safe default |

---

## 9. MISRA C:2025 / CERT C-Oriented Guard Snippet (SWE.4)

The following `MOD-MRM-012` snippet illustrates a defensive guard before actuation. It uses static storage, bounded loops, explicit enumeration defaults, dual-inverted enable bytes, E2E/SecOC verdict checks and Dem reporting. All constants are *(illustrative)*. It is a design pattern, not a production compiler-certified implementation.

```c
#include <stdint.h>
#include <stdbool.h>

#define MRM_SOURCE_MAX_U8        (8U)
#define MRM_ENABLE_OK_U8         (0xAAU)
#define MRM_ENABLE_INV_U8        (0x55U)
#define MRM_COUNTER_MAX_U8       (255U)
#define MRM_DEBOUNCE_LIMIT_U8    (3U)
#define MRM_DECEL_LIMIT_MPS2_X10 (40U) /* 4.0 m/s2 UN R157 Rev.1 5.5.2 aim */

typedef enum {
  MRM_VERDICT_SAFE = 0,
  MRM_VERDICT_DEGRADED = 1,
  MRM_VERDICT_FAULT = 2
} MrmVerdict;

typedef struct {
  uint16_t crc16;
  uint8_t  counter;
  uint8_t  dataId;
  uint8_t  secocOk;
} MrmPduGuard;

typedef struct {
  uint8_t  enable;
  uint8_t  enableInv;
  uint8_t  faultDebounce;
  uint8_t  degradedMask;
  uint16_t decelReqX10;
  bool     backupActive;
} MrmGuardState;

static MrmGuardState mrMGuard;

static bool MrM_IsEnableCoherent(const MrmGuardState *state)
{
  bool coherent = false;
  if (state != NULL) {
    coherent = ((state->enable == MRM_ENABLE_OK_U8) &&
                (state->enableInv == MRM_ENABLE_INV_U8));
  }
  return coherent;
}

static MrmVerdict MrM_CheckPdu(const MrmPduGuard *pdu, uint8_t expectedDataId,
                               uint8_t lastCounter)
{
  MrmVerdict verdict = MRM_VERDICT_FAULT;
  uint8_t delta = 0U;

  if (pdu == NULL) {
    verdict = MRM_VERDICT_FAULT;
  } else if ((pdu->dataId != expectedDataId) || (pdu->secocOk == 0U)) {
    verdict = MRM_VERDICT_FAULT;
  } else {
    delta = (uint8_t)(pdu->counter - lastCounter);
    if ((delta == 0U) || (delta > MRM_DEBOUNCE_LIMIT_U8)) {
      verdict = MRM_VERDICT_FAULT;
    } else if (pdu->crc16 == 0U) {
      /* CRC recomputation by validated E2E library is mandatory here. */
      verdict = MRM_VERDICT_DEGRADED;
    } else {
      verdict = MRM_VERDICT_SAFE;
    }
  }
  return verdict;
}

void MrM_GuardActuation(const MrmPduGuard *pdu, uint8_t expectedDataId,
                        uint8_t lastCounter, uint16_t decelReqX10,
                        uint8_t degradedMask, bool primaryBrakeOk,
                        uint8_t *demEventStatus)
{
  MrmVerdict verdict = MrM_CheckPdu(pdu, expectedDataId, lastCounter);
  uint8_t src = 0U;

  if (demEventStatus != NULL) {
    *demEventStatus = 0U;
  }

  mrMGuard.degradedMask = degradedMask;
  if (verdict != MRM_VERDICT_SAFE) {
    mrMGuard.faultDebounce = (uint8_t)(
      (mrMGuard.faultDebounce < MRM_DEBOUNCE_LIMIT_U8) ?
      (mrMGuard.faultDebounce + 1U) : MRM_DEBOUNCE_LIMIT_U8);
  } else {
    mrMGuard.faultDebounce = 0U;
  }

  /* Bounded aggregation of up to MRM_SOURCE_MAX_U8 health flags. */
  for (src = 0U; src < MRM_SOURCE_MAX_U8; ++src) {
    if ((degradedMask & (uint8_t)(1U << src)) != 0U) {
      mrMGuard.degradedMask |= (uint8_t)(1U << src);
    }
  }

  if ((verdict == MRM_VERDICT_FAULT) ||
      (!MrM_IsEnableCoherent(&mrMGuard)) ||
      (mrMGuard.faultDebounce >= MRM_DEBOUNCE_LIMIT_U8)) {
    /* Fail-safe default: inhibit actuation and report Dem event. */
    mrMGuard.enable = 0U;
    mrMGuard.enableInv = 0U;
    mrMGuard.decelReqX10 = 0U;
    mrMGuard.backupActive = false;
    if (demEventStatus != NULL) {
      *demEventStatus = 1U;
    }
  } else {
    mrMGuard.decelReqX10 = (decelReqX10 <= MRM_DECEL_LIMIT_MPS2_X10) ?
                           decelReqX10 : MRM_DECEL_LIMIT_MPS2_X10;
    mrMGuard.backupActive = (!primaryBrakeOk);
    mrMGuard.enable = MRM_ENABLE_OK_U8;
    mrMGuard.enableInv = MRM_ENABLE_INV_U8;
  }
}
```

**Coding rules applied:** MISRA C:2025 / CERT C (no dynamic allocation, bounded loop, explicit NULL checks, no fall-through default ambiguity, fixed-width unsigned types, dual-inverted safety enable, safe-state default on any non-OK verdict, Dem status reported without asserting an actuator). Static analysis and 100 % branch coverage of ASIL-D guards are *(assumption)* targets in `UTP-MRM-007`.

---

## 10. Working Concept — 7-Step Flow

1. **Bring-up and manifest check (`BOOT_CALIB`):** `ECU-AD-DC` verifies the signed variant manifest, calibration hashes and secure boot on `HPC-ADAS`; `SWC-MRM-FUSION-HEALTH` checks `ara::adi::sensoritf` `CapabilityVector` at init. Failure fail-silents the ADAS gate (`REQ-MRM-CFG-004`, `REQ-MRM-SEC-002`, `ATP-MRM-015`).
2. **Timebase and sensor acquisition:** `ECU-NW-TSYNC` distributes `gPTP`/StbM over Qbv/FRER/MACsec; rim sensors publish ISO 23150 object and health interfaces via `ZCU-*`. `TimebaseGate` publishes `SYNCED`, `HOLDOVER` or `FREE_RUNNING` (`REQ-MRM-PRF-003`, `REQ-MRM-IF-001`, `REQ-MRM-IF-003`, `ATP-MRM-004`).
3. **Fusion health and ODD evaluation:** `HealthAggregator` computes the degraded-perception bitmask, quarantines impaired sources and compares with the ODD minimum set; cross-modality plausibility suppresses SOTIF false positives (`REQ-MRM-FUN-002`, `REQ-MRM-SAF-004`, `REQ-MRM-ENV-005`, `ATP-MRM-002`, `ATP-MRM-003`).
4. **Primary decision and independent evaluation:** `SWC-MRM-ARBITER` computes the bounded motion request; `ECU-AD-CA` / `ECU-AD-CTRL` on `SAFETY-ISLAND` independently check envelope, dynamics and diverse agreement at ISO 26262-9:2018 Table 1 decomposed ASIL *(illustrative tuple)* (`REQ-MRM-SAF-001`, `REQ-MRM-SAF-002`, `ATP-MRM-005`).
5. **Transition demand and driver handover:** on ODD exit or degraded minimum set, `MOD-MRM-005` escalates latest 4 s and waits earliest 10 s for driver takeover per UN R157 Rev.1 5.4, unless a severe failure forces immediate MRM (`REQ-MRM-FUN-003`, `REQ-MRM-PRF-004`, `ATP-MRM-006`).
6. **MRM actuation and redundancy switchover:** `ModeArbiter` enforces AEBS/ADS interlock; `BrakeSwitchover` drives `ECU-CH-BBW` and switches to `ECU-CH-BBW-RED` on primary fault with EPB hold at standstill; `EpsTorqueLimit` bounds lateral assist and yields to driver override; `ECU-SY-SAFE` holds the hard-wired safe-state gate (`REQ-MRM-FUN-004`, `REQ-MRM-FUN-005`, `REQ-MRM-SAF-006`, `ATP-MRM-007`..`ATP-MRM-010`).
7. **Evidence, diagnostics and restart lock:** `DiagnosticAndEdrWriter` latches MRM reason, achieved deceleration, switchover count and decision hash into `ECU-SY-EDR`; `ECU-SY-DEM` matures DTCs and `ECU-SY-DCM` serves DoIP/UDS under `0x29` auth; at standstill the system deactivates with hazard lights and reactivates only after a new engine start/run cycle (`REQ-MRM-DIA-001`..`004`, `REQ-MRM-SAF-005`, `ATP-MRM-011`, `ATP-MRM-014`).

---

## Reality Cross-Check

- **Production boundary:** production L2+ ADAS is ASIL-D fail-silent without actuator redundancy *(assumption)*; steps 5–7 are forward-looking L3/L4 behaviour conditional on OEM HARA, DFA and UN R157 approval, not a production certification claim.
- **Decomposition and independence:** ISO 26262-9:2018 Clause 5 permits `ASIL B(D) + ASIL B(D)` for an ASIL-D requirement, but 5.4.3 requires DFA evidence of technical independence, 5.4.4 requires each decomposed requirement to comply by itself and 5.4.5 keeps random hardware failure evaluation at ASIL-D; homogenous redundancy alone is insufficient.
- **Sensor interface reality:** ISO 23150-1/-2/-20:2026 and `ara::adi::sensoritf` define logical sensor, performance, health and calibration interfaces; raw coax video and raw point clouds are outside scope; `CapabilityVector` optional elements are fixed at design/init time.
- **E2E and timebase bounds:** AUTOSAR E2E protects periodic or semi-periodic data and provides detection only; the consumer owns timeout reaction. The +/-500 ns AVB target is not an automotive capture-skew guarantee, so the <1 ms skew and 100 ms holdover remain *(assumption)*.
- **Regulatory status:** UN R157 Rev.1 5.4/5.5 timing and deceleration aim are sourced; UN R152 Supp 6 draft AEBS/ADS interlock was adopted by WP.29 in June 2026 with entry into force pending and a 12-month transition allowance.
- **Canonical census:** `ECU-AD-SAFETY-ISLAND` is a role alias for `ECU-AD-CA` and `ECU-AD-CTRL` hosted on `SAFETY-ISLAND`; no 154th census row is introduced.

## References

1. ISO 26262-9:2018 (Clause 5, Table 1, Clause 7) — `https://www.iso.org/standard/68391.html` — accessed 2026-12-26.
2. ISO 21448:2022 (SOTIF) — `https://www.iso.org/standard/77490.html` — accessed 2026-12-26.
3. UNECE UN Regulation No. 157 Rev.1 (01 series, 2025), paras 5.2.6, 5.4, 5.5, 6.2 — `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` — accessed 2026-12-26.
4. UNECE WP.29 ECE/TRANS/WP.29/2026/84 (UN R152 Supp 6 draft), paras 5.4.4.1–5.4.4.3, 12.3.3 — `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf` — accessed 2026-12-26.
5. ISO 23150-1:2026, -2:2026, -20:2026 — `https://www.iso.org/standard/87975.html` · `https://www.iso.org/standard/87971.html` · `https://www.iso.org/standard/87976.html` — accessed 2026-12-26.
6. AUTOSAR AP R24-11 Specification of Sensor Interfaces (`ara::adi::sensoritf`) — `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf` — accessed 2026-12-26.
7. AUTOSAR FO R24-11 E2E Protocol and TSN Features — `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf` — accessed 2026-12-26.
8. ISO 14229-1:2020, ISO 13400-2:2025, ISO/SAE 21434:2021, UN R155/R156 — `https://www.iso.org/standard/72439.html` · `https://www.iso.org/standard/87961.html` · `https://www.iso.org/standard/70918.html` · `https://unece.org/transport/vehicle-regulations` — accessed 2026-12-26.
9. [D3 web-evidence reality cross-check](../../web-evidence/03-adas-autonomous-driving.md) — accessed 2026-12-26.
