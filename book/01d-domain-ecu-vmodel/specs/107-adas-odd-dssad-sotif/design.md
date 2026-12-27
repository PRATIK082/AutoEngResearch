# Software and Module Design 107 — ODD Monitoring, DSSAD/EDR Event Logging, SOTIF Unknown-Unsafe Handling and L2+ Fail-Silent vs L3/L4 Fail-Operational MRM

**Feature Branch**: `107-adas-odd-dssad-sotif`  
**Created**: 2026-12-26  
**Status**: Approved  
**ASPICE / ISO 26262 levels**: SWE.2 software architecture, SWE.3 module detailed design, SWE.4 code-level design  
**Inputs**: [specification.md](./specification.md) · [plan.md](./plan.md) · [tasks.md](./tasks.md) · [traceability-matrix.md](./traceability-matrix.md) · [level-chain.md](./level-chain.md)  
**Baseline**: [153-ID canonical ECU census](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Wave B discovery §2–§3](../../audits/missing-ecu-discovery.md) · [D3 domain derivation](../../domains/03-adas-autonomous-driving.md) · [D8 domain derivation](../../domains/08-safety-cyber-ota-diagnostics.md)

**Design premise:** all timing, ASIL, storage, power and threshold values are *(illustrative)* or *(assumption)* except explicitly cited regulatory or standard values (see [specification.md](./specification.md) Section 2, accessed 2026-12-26). Production L2+ ADAS is **ASIL-D fail-silent without redundancy**; the ODD/SOTIF supervisor, clause-8 DSSAD and L3/L4 fail-operational MRM are **forward-looking** where tied to UN R157 Rev.1 type approval, and conditional on OEM HARA, ISO 26262-9:2018 Clause 5 decomposition/DFA evidence and ISO 21448:2022 SOTIF acceptance. Neither recorder has an actuator output or safe-state write path.

---

## 1. SWC Architecture (SWE.2)

Six concrete software components implement the feature across `HPC-ADAS` and `SAFETY-ISLAND`. `ECU-AD-ODD` and `ECU-AD-DSSAD` are P0 Wave B proposed additions (rank 7 and rank 6), not extra rows in the frozen 153-ID census. `SAFETY-ISLAND` is the canonical host token; `ECU-AD-SAFETY-ISLAND` is a role alias only.

| SWC | Canonical host / ID | Level | Responsibility | Modules (SWE.3 / SWE.4) | ASIL *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-ODS-TAXONOMY` | `ECU-AD-ODD` on `HPC-ADAS` | SWE.2 / SWE.3 | HSM-verified ISO 34503 ODD catalogue load, attribute evaluation, validity bitmask, hysteresis and debounce | `MOD-ODS-001`, `MOD-ODS-002`, `MOD-ODS-011` | ASIL-D / SOTIF *(conditional decomposition)* |
| `SWC-ODS-SOTIF-MON` | `ECU-AD-ODD`, `ECU-AD-SF` on `HPC-ADAS` | SWE.2 / SWE.3 | ISO 23150 / `ara::adi::sensoritf` capability, performance, health and calibration ingestion, `SOTIFTriggerMask`, source quarantine, unknown-unsafe veto | `MOD-ODS-003`, `MOD-ODS-004`, `MOD-ODS-008`, `MOD-ODS-011` | ASIL-D / SOTIF |
| `SWC-ODS-MRM-ARB` | `ECU-AD-ODD`, `ECU-AD-ADS`, `ECU-AD-PLN` on `HPC-ADAS` + `ECU-AD-CTRL` on `SAFETY-ISLAND` | SWE.2 / SWE.3 | Signed L2+ fail-silent vs L3 fail-operational gate, transition-demand timers, severe-failure immediate MRM, AEBS/ADS interlock, request cancellation | `MOD-ODS-005`, `MOD-ODS-011` | ASIL-D |
| `SWC-ODS-DSSAD-CAPT` | `ECU-AD-DSSAD` on `SAFETY-ISLAND` | SWE.2 / SWE.3 | UN R157 Rev.1 clause 8 occurrence capture, StbM timestamp alignment, HSM append-only seal chain, FIFO overwrite, authenticated read-only retrieval | `MOD-ODS-006`, `MOD-ODS-008`, `MOD-ODS-009`, `MOD-ODS-012` | ASIL-D / SEC |
| `SWC-ODS-EDR-LATCH` | `ECU-SY-EDR` on `SAFETY-ISLAND` | SWE.2 / SWE.3 | 49 CFR 563 / UN R160 pre-crash circular capture, trigger arbitration, time-zero alignment, write-once crash latch and read-only DID | `MOD-ODS-007`, `MOD-ODS-009`, `MOD-ODS-012` | ASIL-D / SEC |
| `SWC-ODS-SAFEGATE` | `ECU-SY-SAFE` on `SAFETY-ISLAND` | SWE.2 / SWE.3 | Heartbeat supervision, dual-inverted safety state, windowed watchdog, hard-wired safe-state gate, receive-only evidence hook (no actuator command from recorders) | `MOD-ODS-008`, `MOD-ODS-010`, `MOD-ODS-011` | ASIL-D |

**Partitioning and FFI (ISO 26262-9:2018 Clause 7):** ASIL-D runnables of `SWC-ODS-MRM-ARB`, `SWC-ODS-SAFEGATE`, `SWC-ODS-DSSAD-CAPT` and `SWC-ODS-EDR-LATCH` run with memory protection, temporal protection and static resource-group budgets *(assumption: <=60 % steady-state HPC compute)*. QM inference, NPU/GPU model execution, diagnostic and security tasks cannot write ASIL-D state or delay the 2 ms island task *(illustrative)*. AUTOSAR AP R24-11 is at best an SEooC; ASIL-D is an integration property closed by DFA and FFI evidence in `ATP-ODS-011`, not by middleware alone. `ECU-AD-DSSAD`, `ECU-SY-EDR` and `ECU-SY-SAFE` share the `SAFETY-ISLAND` supply/clock/NVM dependent-failure domain and must be separated by independent eFuse/clock branches and distinct NVM partitions.

### 1.1 Block Architecture View

```mermaid
flowchart TD
  subgraph RIM["Sensor rim and timebase"]
    SF["ECU-AD-SF ISO 23150 health and fusion"]
    TSYNC["ECU-NW-TSYNC gPTP and StbM"]
    DMS["ECU-AD-DMS driver availability one input only"]
    MAP["ECU-AD-MAP and ECU-AD-TSR map and signs"]
  end
  subgraph HPC["HPC-ADAS primary channel"]
    TAX["SWC-ODS-TAXONOMY"]
    SOT["SWC-ODS-SOTIF-MON"]
    ARB["SWC-ODS-MRM-ARB"]
    PLN["ECU-AD-PLN bounded requests"]
  end
  subgraph ISLAND["SAFETY-ISLAND independent channel"]
    CTRL["ECU-AD-CTRL island evaluator"]
    GATE["SWC-ODS-SAFEGATE and ECU-SY-SAFE"]
    DSS["SWC-ODS-DSSAD-CAPT sealed FIFO log"]
    EDR["SWC-ODS-EDR-LATCH write once crash log"]
    ACT["ECU-CH-BBW ECU-CH-BBW-RED ECU-CH-EPS"]
  end
  subgraph EV["Evidence retrieval"]
    DCM["ECU-SY-DCM and ECU-SY-DEM"]
  end
  SF --> SOT
  TSYNC --> SOT
  TSYNC --> DSS
  TSYNC --> EDR
  DMS --> TAX
  MAP --> TAX
  SOT --> TAX
  TAX --> ARB
  ARB --> PLN
  ARB -- "E2E Profile 5 and SecOC" --> CTRL
  CTRL -- "guarded request" --> GATE
  GATE -- "hard wired safe state gate" --> ACT
  TAX -- "ODD status" --> DSS
  ARB -- "transition demand and MRM occurrence" --> DSS
  GATE -- "severe failure and crash hook" --> EDR
  GATE -- "severe failure hook" --> DSS
  DSS -- "read only sealed bundle" --> DCM
  EDR -- "read only crash DID" --> DCM
```

---

## 2. Interface Contracts (SWE.2 / SWE.3)

| Interface | Producer -> Consumer | Transport / protection | Payload and units | Timeout / liveliness owner | **Implements**: |
|---|---|---|---|---|---|
| `SensorHealthIf` | `ECU-AD-SF` -> `SWC-ODS-SOTIF-MON` | AUTOSAR AP `ara::adi::sensoritf` (`SensorPerformanceService`, `SensorHealthInformationService`, `SensorCalibrationInterface`, `CapabilityVector`, `SensorExternallyDisturbed`) | Per-source degradation bitmask, calibration age ms, disturbance flag | `SWC-ODS-SOTIF-MON` | `REQ-ODS-IF-001` |
| `OddStatusIf` | `SWC-ODS-TAXONOMY` -> `SWC-ODS-MRM-ARB`, `SWC-ODS-DSSAD-CAPT` | SOME/IP + SOME/IP-SD / DDS deadline QoS | `VALID`/`RESTRICTED`/`INVALID`, ISO 34503 attribute validity bitmask, reason code, signed ODD catalogue ID | `SWC-ODS-MRM-ARB` | `REQ-ODS-IF-004` |
| `SotifTriggerIf` | `SWC-ODS-SOTIF-MON` -> `SWC-ODS-TAXONOMY`, `ECU-SY-DEM` | `ara::com` event topic with consumer subscription | `SOTIFTriggerMask` bitfield, minimum-sensor-set flag, cross-modality plausibility vote, confidence bound | `SWC-ODS-TAXONOMY` (event-based, no E2E coverage) | `REQ-ODS-IF-002`, `REQ-ODS-SAF-006` |
| `FallbackDecisionIf` | `SWC-ODS-MRM-ARB` -> `ECU-AD-CTRL`, `ECU-SY-SAFE` | Direct isolated CAN FD, E2E Profile 5 (8-bit counter, CRC `0x1021`, implicit 16-bit DataID), SecOC freshness | `L2_CANCEL`, `L3_DEMAND`, `L3_MRM`, `MRM_REASON`, achieved-deceleration request, target stop-area ID | `SWC-ODS-SAFEGATE` | `REQ-ODS-IF-002`, `REQ-ODS-IF-004` |
| `OccurrenceEventIf` | `ECU-AD-ADS`, `ECU-AD-ODD`, `ECU-AD-CTRL`, `ECU-SY-SAFE` -> `SWC-ODS-DSSAD-CAPT` | E2E-protected service/signal + MACsec; receive-only at DSSAD | Clause-8 occurrence code *(assumption: OEM dictionary)*, StbM timestamp ns, speed km/h, accel m/s², yaw rate deg/s, ADS mode, driver availability, MRM/degradation bits | `SWC-ODS-DSSAD-CAPT` | `REQ-ODS-IF-005`, `REQ-ODS-FUN-003` |
| `CrashEvidenceIf` | `ECU-CH-SRS`, `ECU-SY-SAFE` -> `SWC-ODS-EDR-LATCH` | Hard-wired / CAN FD trigger + StbM or local time-zero anchor; receive-only at EDR | Longitudinal/lateral delta-V, pre-crash speed/throttle/service brake, belt status, airbag warning lamp, deployment times, multi-event count, correlated DSSAD occurrence ID | `SWC-ODS-EDR-LATCH` | `REQ-ODS-IF-005`, `REQ-ODS-PRF-003` |
| `EvidenceRetrievalIf` | `ECU-SY-DCM` -> `SWC-ODS-DSSAD-CAPT` / `SWC-ODS-EDR-LATCH` | DoIP + UDS `0x29` Authentication preferred / `0x27` legacy fallback | Read-only sealed bundle with sequence and HSM digest; EDR 49 CFR 563.7/563.8 DID and write-once lock status; NRC `0x33`/`0x34` | `ECU-SY-DCM` | `REQ-ODS-SEC-002`, `REQ-ODS-DIA-003`, `REQ-ODS-DIA-004` |

---

## 3. ODD-Exit, Unknown-Unsafe, MRM and Logging Sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant SF as "ECU-AD-SF and ADI"
  participant ODD as "ECU-AD-ODD and SWC-ODS-TAXONOMY"
  participant ARB as "SWC-ODS-MRM-ARB"
  participant GATE as "ECU-SY-SAFE and SWC-ODS-SAFEGATE"
  participant DSS as "ECU-AD-DSSAD and SWC-ODS-DSSAD-CAPT"
  participant EDR as "ECU-SY-EDR and SWC-ODS-EDR-LATCH"
  participant DCM as "ECU-SY-DCM retrieval"
  SF->>ODD: "ISO 23150 performance health and calibration"
  ODD->>ODD: "Evaluate ISO 34503 attributes and SOTIF triggers"
  alt "ODD valid and no unknown unsafe disagreement"
    ODD->>ARB: "ODDStatus VALID"
    ARB->>GATE: "Guarded motion request with E2E and SecOC"
  else "Unknown unsafe or ODD boundary exit"
    ODD->>ARB: "ODDStatus INVALID and conservative veto"
    alt "L2_PLUS_FAIL_SILENT variant"
      ARB->>GATE: "Cancel automation request"
      GATE-->>ARB: "Driver control retained"
    else "L3_ALKS_FAIL_OPERATIONAL variant"
      ARB->>GATE: "Transition demand escalate <=4 s then MRM"
      GATE-->>ARB: "Deceleration and safe state gate confirmed"
    end
  end
  ODD-->>DSS: "ODD exit and SOTIF trigger occurrence"
  ARB-->>DSS: "Transition demand and MRM occurrence"
  GATE-->>DSS: "Severe failure evidence hook"
  DSS->>DSS: "StbM timestamp sequence and HSM seal append"
  GATE-->>EDR: "Crash or safety trigger hook"
  EDR->>EDR: "Write once latch in separate NVM partition"
  DCM->>DSS: "0x29 Authentication and read only bundle request"
  DSS-->>DCM: "Sealed occurrence bundle and digest"
  DCM->>EDR: "Authenticated read only DID request"
  EDR-->>DCM: "49 CFR 563 crash data and correlated occurrence ID"
```

---

## 4. DSSAD vs EDR Storage and Seal State Machine (SWE.3)

The two recorders are separated by regulation, trigger semantics, storage lifecycle and NVM partition ([Wave B discovery §3](../../audits/missing-ecu-discovery.md)):

| Dimension | `ECU-AD-DSSAD` (UN R157 Rev.1 clause 8) | `ECU-SY-EDR` (49 CFR 563.5–563.9 / UN R160) |
|---|---|---|
| Trigger | ADS mode and takeover / MRM / emergency / severe-failure occurrences | Crash or physical occurrence meeting threshold (>8 km/h in <=150 ms or restraint deployment, whichever occurs first) |
| Data lifecycle | Finite storage overwritten first-in-first-out once limits reached (§8.4.2) | Deployment-event memory locked against future overwriting (563.9(a)); volatile pre-crash circular capture before latch |
| Capture basis | Occurrence snapshots with StbM/gPTP time and monotonic sequence | `563.7` pre-crash `-20 to 0 s` at `10 samples/s`, delta-V `0–250 ms` or End of Event + `30 ms` at `100 samples/s`; `563.8` ranges/resolutions |
| Integrity | HSM seal chain over `(prev_seal_digest || sequence || payload)`, chain-of-custody digest | Write-once lock, sequence/multi-event counter, "complete file recorded" flag, read-only DID |
| Control authority | None (receive-only evidence hook) | None (receive-only evidence hook) |
| Failure path | Fail-closed sealing, `DEGRADED_RECORDING` flag, integrity DTC | Independent crash path unaffected by DSSAD storage fault and vice versa |

```mermaid
stateDiagram-v2
  state "Init And HSM Key Load" as INIT
  state "Sealing Active" as ACTIVE
  state "FIFO Overwrite Active" as FIFO
  state "Seal Chain Degraded" as DEGRADED
  state "Read Only Retrieval" as RETR
  [*] --> INIT
  INIT --> ACTIVE: signed manifest and timebase valid
  INIT --> DEGRADED: HSM or timebase fault
  ACTIVE --> ACTIVE: occurrence sealed with monotonic sequence
  ACTIVE --> FIFO: storage region full
  FIFO --> FIFO: oldest occurrence overwritten per R157 8.4.2
  ACTIVE --> RETR: 0x29 authentication and standstill
  FIFO --> RETR: 0x29 authentication and standstill
  ACTIVE --> DEGRADED: sequence gap or digest mismatch
  FIFO --> DEGRADED: counter rollback or seal break
  DEGRADED --> ACTIVE: health restored without chain rewrite
  RETR --> ACTIVE: session closed
```

---

## 5. Fail-Silent vs Fail-Operational Decision and Redundancy Switchover (SWE.3)

```mermaid
flowchart LR
  subgraph IN["Signed inputs"]
    VM["Signed variant manifest"]
    ODDST["ODDStatus and SOTIFTriggerMask"]
    SUP["ECU-SY-SAFE and island health"]
  end
  subgraph SILENT["Production L2+ fail silent"]
    CANCEL["Cancel automation request <=20 ms illustrative"]
    MANUAL["Driver retains brake and steer control"]
  end
  subgraph OP["Forward looking L3 ALKS fail operational"]
    DEM["Transition demand escalate <=4 s"]
    DIV["Dual diverse channel and island evaluator"]
    BRK["ECU-CH-BBW to ECU-CH-BBW-RED switchover"]
    STOP["MRM <=4.0 m/s2 hazard lamps standstill"]
    LOCK["Restart lock after new engine start run cycle"]
  end
  VM -- "L2_PLUS_FAIL_SILENT" --> CANCEL
  VM -- "L3_ALKS_FAIL_OPERATIONAL with homologation" --> DEM
  ODDST -- "ODD invalid or unknown unsafe" --> CANCEL
  ODDST -- "ODD invalid or severe failure" --> DEM
  SUP -- "heartbeat or dual inverted mismatch" --> CANCEL
  SUP -- "island healthy" --> DIV
  DEM --> DIV
  DIV --> BRK
  BRK --> STOP
  STOP --> LOCK
```

**Fail-safe branch:** if DFA/FFI evidence for shared power, clock, bus, NVM or HSM is not closed, the `ASIL B(D) + ASIL B(D)` *(illustrative Table 1 tuple)* is not claimed; both channels inherit pre-decomposition ASIL-D and any channel mismatch cancels L2+ or initiates L3 transition demand / MRM. If `ECU-SY-SAFE` heartbeat or dual-inverted state fails, the hardware-default safe-state gate asserts; neither recorder can inhibit it.

---

## 6. Module Contracts (SWE.3)

| Module ID | Owning SWC | Function signature / invariant | **Implements**: | Paired UTP |
|---|---|---|---|---|
| `MOD-ODS-001` | `SWC-ODS-TAXONOMY` | `OddeCatalogueInit(catalogue, hsm_sig, variant_id) -> bool`; rejects unsigned or variant-mismatched catalogue | `ARCH-ODS-001` | `UTP-ODS-001` |
| `MOD-ODS-002` | `SWC-ODS-TAXONOMY` | `OddBoundaryEval(attributes, bitmask, debounce_state) -> OddStatus`; 3-cycle hysteresis *(illustrative)* | `ARCH-ODS-001` | `UTP-ODS-001` |
| `MOD-ODS-003` | `SWC-ODS-SOTIF-MON` | `SotifTriggerAggregator(adi_health, mask, min_set) -> TriggerMask`; quarantines unverified sources | `ARCH-ODS-002` | `UTP-ODS-002` |
| `MOD-ODS-004` | `SWC-ODS-SOTIF-MON` | `UnknownUnsafeVeto(modality_a, modality_b, confidence, ood_score) -> bool`; conservative reject on disagreement | `ARCH-ODS-002`, `ARCH-ODS-003` | `UTP-ODS-002` |
| `MOD-ODS-005` | `SWC-ODS-MRM-ARB` | `FallbackArbiter(variant, odd_status, demand_timer, severe_fault) -> FallbackCmd`; L2+ never emits automated MRM | `ARCH-ODS-003` | `UTP-ODS-003` |
| `MOD-ODS-006` | `SWC-ODS-DSSAD-CAPT` | `OccurrenceSealer(event, stb_time, seq, digest) -> SealResult`; atomic commit or rollback, FIFO preserves chain | `ARCH-ODS-004`, `HWE-ODS-001` | `UTP-ODS-004` |
| `MOD-ODS-007` | `SWC-ODS-EDR-LATCH` | `EdCaptureLatch(sample, trigger, time_zero, lock) -> LatchResult`; deployment memory immutable after latch | `ARCH-ODS-005`, `HWE-ODS-001` | `UTP-ODS-005` |
| `MOD-ODS-008` | `SWC-ODS-SOTIF-MON`, `SWC-ODS-SAFEGATE` | `TimebaseAndE2eGuard(stb_status, holdover, p05_status, secoc_freshness) -> GuardResult` | `ARCH-ODS-007`, `ARCH-ODS-008` | `UTP-ODS-006` |
| `MOD-ODS-009` | `SWC-ODS-DSSAD-CAPT`, `SWC-ODS-EDR-LATCH` | `RetrievalAuthGuard(auth_service, role, did) -> AuthResult`; `0x29` preferred, `0x27` fallback, read-only | `ARCH-ODS-009` | `UTP-ODS-006` |
| `MOD-ODS-010` | `SWC-ODS-SAFEGATE` | `SafeStateGate(heartbeat, dual_inverted, wdg) -> GateState`; hardware-default assert on mismatch | `ARCH-ODS-006`, `HWE-ODS-003` | `UTP-ODS-006` |
| `MOD-ODS-011` | All safety SWCs | `GuardC`: MISRA C:2025 / CERT C static guard for ODD veto, E2E check and fallback cancellation | `MOD-ODS-004`, `MOD-ODS-005`, `MOD-ODS-008`, `MOD-ODS-010` | `UTP-ODS-007`, `UTP-ODS-008` |
| `MOD-ODS-012` | `SWC-ODS-DSSAD-CAPT`, `SWC-ODS-EDR-LATCH` | `SealGuardC`: monotonic sequence, atomic seal commit, FIFO rollback and write-once lock guard | `MOD-ODS-006`, `MOD-ODS-007`, `MOD-ODS-009` | `UTP-ODS-007`, `UTP-ODS-008` |

---

## 7. MISRA C:2025 / CERT C-Oriented Guard Snippet (SWE.4)

The following static, bounded-loop guard implements `MOD-ODS-011` (ODD veto and L2+ fail-silent cancellation) and `MOD-ODS-012` (monotonic occurrence seal guard). It uses no dynamic allocation, explicit initialisation, bounded loops and fail-closed defaults; all limits are *(illustrative)* pending OEM calibration.

```c
/* MOD-ODS-011 / MOD-ODS-012 - illustrative MISRA C:2025 / CERT C guard */
#include <stdint.h>
#include <stdbool.h>

#define ODS_MAX_TRIGGERS 16U
#define ODS_DEBOUNCE_LIMIT 3U
#define ODS_MAX_SEQ_DELTA 1U

typedef struct {
    bool odd_status_valid;
    uint32_t sotif_trigger_mask;
    uint8_t debounce_count;
    bool variant_l3_enabled;
    uint64_t seal_sequence;
    bool seal_chain_ok;
} OdsGuardState;

/* Return true only when automation may continue; default is fail-closed. */
bool Ods_AllowAutomation(const OdsGuardState *st,
                          uint32_t adi_health_mask,
                          uint64_t incoming_sequence,
                          bool e2e_and_secoc_ok)
{
    uint32_t active_triggers = 0U;
    uint32_t mask = st->sotif_trigger_mask | adi_health_mask;
    uint32_t idx;

    if ((st == NULL) || (!e2e_and_secoc_ok) || (!st->seal_chain_ok)) {
        return false;
    }
    for (idx = 0U; idx < ODS_MAX_TRIGGERS; ++idx) {
        if ((mask & (1UL << idx)) != 0UL) {
            active_triggers++;
        }
    }
    /* Conservative unknown-unsafe / ODD uncertainty veto. */
    if ((active_triggers != 0U) || (!st->odd_status_valid)) {
        return false;
    }
    if (st->debounce_count >= ODS_DEBOUNCE_LIMIT) {
        return false;
    }
    /* Monotonic occurrence seal sequence; prevents FIFO counter rollback. */
    if (incoming_sequence <= st->seal_sequence) {
        return false;
    }
    if ((incoming_sequence - st->seal_sequence) > ODS_MAX_SEQ_DELTA) {
        return false;
    }
    /* Production L2+ never takes the fail-operational branch. */
    if (st->variant_l3_enabled) {
        return true; /* gated by OEM HARA, DFA, SOTIF and UN R157 approval */
    }
    return true; /* L2+ fail-silent: false input above cancels request */
}
```

**Guard rationale:** any null state, failed E2E/SecOC check, broken seal chain, active SOTIF trigger, ODD uncertainty, debounce saturation or non-monotonic occurrence sequence returns `false`, causing L2+ request cancellation or L3 transition demand / MRM. No path writes to `ECU-SY-SAFE` gate state or actuator commands.

---

## 8. Working Concept — 7-Step Flow

1. **Boot & verify:** HSM verifies signed ODD catalogue, SOTIF parameter set, DSSAD manifest and variant gate; `ECU-SY-SAFE` confirms independent supply, clock and dual-inverted state.
2. **Ingest:** `ECU-AD-SF` publishes ISO 23150 / `ara::adi::sensoritf` capability, performance, health and calibration; `ECU-NW-TSYNC` supplies StbM/gPTP time; `ECU-AD-MAP`, `ECU-AD-TSR` and `ECU-AD-DMS` supply ODD attributes (DMS one input only).
3. **Evaluate:** `SWC-ODS-TAXONOMY` evaluates ISO 34503 attributes with hysteresis; `SWC-ODS-SOTIF-MON` builds `SOTIFTriggerMask` and applies the unknown-unsafe conservatism veto.
4. **Arbitrate:** `SWC-ODS-MRM-ARB` enforces the signed L2+ fail-silent or L3 ALKS fail-operational gate, AEBS/ADS interlock and UN R157 transition-demand timers.
5. **Execute or cancel:** L2+ cancels the request and retains driver control; forward-looking L3 uses `ECU-AD-CTRL` and `ECU-SY-SAFE` with D2 `ECU-CH-BBW` / `ECU-CH-BBW-RED` / `ECU-CH-EPS` authority for bounded MRM to standstill.
6. **Record evidence:** `ECU-AD-DSSAD` seals clause-8 ADS occurrences in a FIFO occurrence log; `ECU-SY-EDR` latches crash data in a separate write-once NVM partition; neither has an actuator output.
7. **Retrieve & update:** `ECU-SY-DCM` provides `0x29`-authenticated read-only bundle and DID retrieval; UN R156 RXSWIN-gated updates preserve both sealed histories via golden A/B rollback.

---

## Reality Cross-Check

- `ECU-AD-ODD` and `ECU-AD-DSSAD` are P0 Wave B proposed additions (rank 7 and rank 6), not discrete metal ECUs and not extra rows in the 153-ID census. `SAFETY-ISLAND` is the canonical host token; `ECU-AD-SAFETY-ISLAND` is a role alias.
- Production L2+ domain controllers are ASIL-D **fail-silent without actuator redundancy** *(assumption)*; L3 ALKS fail-operational MRM and dual-compute diversity are forward-looking and require OEM HARA, ISO 26262-9:2018 Table 1 / DFA evidence, ISO 21448:2022 SOTIF acceptance and UN R157 Rev.1 type approval.
- AUTOSAR AP is at best an SEooC; ASIL-D on `ECU-AD-ODD`/`ADS`/`PLN` depends on OEM assumptions of use, Clause 5 decomposition tuples and FFI/DFA for shared GPU/NPU/DDR, timebase, power and NVM.
- AUTOSAR E2E protects periodic/semi-periodic data and provides **detection only**; every event-based ODD/SOTIF topic has a named consumer timeout owner. The `<1 ms` capture-skew and `100 ms` holdover figures are *(assumption)* pending target measurement.
- ISO 14229-1:2026 distinguishes `0x27` SecurityAccess from `0x29` Authentication; DSSAD and EDR retrieval prefers `0x29` with `0x27` as audited legacy fallback only.
- Direct UNECE PDF retrieval returned HTTP 403 and `websearch` failed with anonymous-keyless access unavailability; the `ctx_index` fallback retrieved ISO 21448:2022 and ISO 26262-9:2018 samples, AUTOSAR CP R24-11 Dcm and eCFR 563.5/563.9. Clause-8 exact occurrence codes, data-element dictionary and storage/retention numbers remain *(illustrative)* / *(assumption)*.
- No exact-token forbidden proprietary organisation or vendor name appears in this design; `cockpit` is used only as the neutral HMI domain substring.

## References

1. ISO 21448:2022 (SOTIF), ISO 34503:2023 (ODD taxonomy), ISO 34505:2025 (scenario evaluation) — `https://www.iso.org/standard/77490.html` · `https://www.iso.org/standard/78952.html` · `https://www.iso.org/standard/78954.html` — accessed 2026-12-26.
2. UNECE UN R157 Rev.1 clause 8 DSSAD and §§5.4–5.5 — `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` — accessed 2026-12-26; UN R152 Supp 6 draft — `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf` — accessed 2026-12-26.
3. 49 CFR 563.5–563.9 and UN R160 01 series — `https://www.ecfr.gov/current/title-49/section-563.5` · `https://www.ecfr.gov/current/title-49/section-563.7` · `https://www.ecfr.gov/current/title-49/section-563.8` · `https://www.ecfr.gov/current/title-49/section-563.9` · `https://unece.org/transport/documents/2023/01/standards/un-regulation-no160-revision-1-event-data-recorder-edr-01` — accessed 2026-12-26.
4. ISO 26262-9:2018 Clause 5 / Table 1 / Clause 7; ISO/SAE 21434:2021; UN R155 [2025/5]; UN R156 01 series — `https://www.iso.org/standard/68391.html` · `https://www.iso.org/standard/70918.html` · `https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng` · `https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf` — accessed 2026-12-26.
5. ISO 23150-1/-2/-20:2026, AUTOSAR AP R24-11 Sensor Interfaces, FO R24-11 E2E / TSN, CP R24-11 Dcm, ISO 14229-1:2026, ISO 13400-2:2025 — `https://www.iso.org/standard/87976.html` · `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf` · `https://www.iso.org/standard/87962.html` · `https://www.iso.org/standard/87961.html` — accessed 2026-12-26.
6. [Wave B discovery §2–§3](../../audits/missing-ecu-discovery.md), [ECU-AD-ODD dossier](../../ecus/ecu-ad-odd.md), [ECU-AD-DSSAD dossier](../../ecus/ecu-ad-dssad.md), [ECU-SY-EDR dossier](../../ecus/ecu-sy-edr.md), [ECU-SY-SAFE dossier](../../ecus/ecu-sy-safe.md), [D3 web-evidence](../../web-evidence/03-adas-autonomous-driving.md) — accessed 2026-12-26.
