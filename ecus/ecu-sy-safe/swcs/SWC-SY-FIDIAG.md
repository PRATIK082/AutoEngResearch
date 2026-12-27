# SWC-SY-FIDIAG

**Parent ECU:** `ECU-SY-SAFE`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-safe.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-safe.md).

### 6.3 `SWC-SY-FIDIAG` — Fault Injection / Limp-Home & Diagnostics Interface

**Responsibility:** provide (a) bounded, authenticated fault-injection self-test for bench and production-end-of-line verification of the supervision and gate paths, with hard interlocks so a field-injected fault cannot persist; (b) limp-home configuration readout and controlled parameter adaptation within a signed calibration envelope; (c) read-only UDS diagnostics (`0x10`, `0x19`, `0x22`, `0x29`, `0x31` gated), DTC/freeze-frame reporting and Dem/EDR event propagation. ASIL-D for latch/evidence path, ASIL-B(D) for diagnostic dispatch, SEC for authentication gate.

| Direction | Port / signal | Type / protection | Period | Source / sink |
|---|---|---|---|---|
| In | UDS request via DoIP-to-CAN route | ISO 14229-1 / ISO-TP, `0x29` Authentication proof | On tester request | `ECU-SY-DCM` |
| In | `SafetyStateLatch`, `SupervisionEvent`, `EvidenceTrigger` | Static RTE ASIL-D | On event | `SWC-SY-SAFEGATE`, `SWC-SY-HBMON` |
| In | Signed calibration and variant configuration record | CRC + HSM signature verdict | Boot / on update | `ECU-SY-HSM`, `ECU-SY-UCM` |
| Out | DTC / DFC, freeze frame, DID/RID responses | Dem / Dcm static API | On event / request | `ECU-SY-DEM`, `ECU-SY-DCM`, `ECU-SY-EDR` |
| Out | Bounded fault-injection stimulus | Internal RTE test port, single-shot with watchdog timeout `<= 20 ms` *(illustrative)* | Bench / EOL only | `SWC-SY-HBMON`, `SWC-SY-SAFEGATE` |
| Out | Limp-home parameter set | CRC-checked read-only calibration view | On mode change | `SWC-SY-SAFEGATE` |

**Scheduling:** `FiDiag_Run` event-triggered on UDS indication with WCET `<= 2 ms` *(illustrative)*; never preempts `Supervise_Run` or `SafeStateOut_Run`; access to safety state is read-only through MPU-protected memory. Fault-injection routine `0x31` is locked out whenever vehicle speed > `0 km/h` *(illustrative)* or any DTC is active, and is disabled in field configurations by variant coding *(assumption)*.

**Calibration:** `FiMaxDuration` `20 ms`, `FiMaxIterations` `1`, `LimpHomeSpeedLimit` `40 km/h`, `LimpHomeDecel` `2.0 m/s2`, `DTCDebounceThreshold` `3` events, DTC/DFC numbering and freeze-frame DID list — all *(illustrative)* pending OEM diagnostics authority.

**Diagram 14 — `SWC-SY-FIDIAG` Block Architecture** (traces `REQ-SAFE-DIAG-001`, `REQ-SAFE-SEC-002`).

```mermaid
flowchart LR
  UDS["UDS request from ECU-SY-DCM"] --> AUTH["0x29 Authentication and session gate"]
  AUTH -->|"Denied"| NRC["NRC 0x33 or 0x34 no state access"]
  AUTH -->|"Granted"| ROUTER["Read-only DID RID router"]
  ROUTER --> DID["DID supervision counters and calibration CRC"]
  ROUTER --> DTC["0x19 DTC and freeze-frame readout"]
  ROUTER --> FI["Bounded fault-injection sequencer with timeout"]
  ROUTER --> LIMP["Signed limp-home configuration view"]
  LATCH["Latched safety state and events"] --> MAT["Debounce maturity and EDR trigger"]
  MAT --> EDR["ECU-SY-EDR"]
  MAT --> DEM["ECU-SY-DEM"]
  FI -->|"Stimulus single-shot test port"| HB["SWC-SY-HBMON test input"]
  FI -->|"Stimulus single-shot test port"| FG["SWC-SY-SAFEGATE test input"]
```

**Diagram 15 — `SWC-SY-FIDIAG` Fault-Injection and Limp-Home Decision Flowchart** (traces `REQ-SAFE-SEC-002`, `REQ-SAFE-DIAG-001`).

```mermaid
flowchart TD
  REQ["0x31 RoutineControl or limp-home request"] --> AUTH{"0x29 Authentication and secured session valid"}
  AUTH -->|"No"| DENY["NRC 0x33 or 0x34 log security event"]
  AUTH -->|"Yes"| STATE{"Safety state NOMINAL or LIMP_HOME"}
  STATE -->|"No"| DENY
  STATE -->|"Yes"| GATES{"Standstill zero speed and voltage in window"}
  GATES -->|"No"| COND["NRC 0x22 conditions not correct"]
  GATES -->|"Yes"| CFG{"Bench or EOL variant coding enabled"}
  CFG -->|"No"| DENY
  CFG -->|"Yes"| BOUND{"Request within single-shot bounded stimulus envelope"}
  BOUND -->|"No"| DENY
  BOUND -->|"Yes"| RUN["Execute bounded stimulus with hardware timeout"]
  RUN --> VERIFY{"Expected supervision and gate reaction observed"}
  VERIFY -->|"Yes"| PASS["Positive response and Dem pass record"]
  VERIFY -->|"No"| FAIL["Force safe state latch DTC and EDR evidence"]
```

**Diagram 16 — `SWC-SY-FIDIAG` UDS Read-Only Diagnostic Sequence** (traces `UC-SAFE-006`, `ATP-SAFE-006`).

```mermaid
sequenceDiagram
  participant T as Workshop tester
  participant DCM as ECU-SY-DCM
  participant FI as SWC-SY-FIDIAG
  participant DEM as ECU-SY-DEM
  participant EDR as ECU-SY-EDR
  T->>DCM: "0x10 0x03 ExtendedDiagnosticSession"
  DCM->>FI: "Session indication and routing auth state"
  T->>DCM: "0x29 Authentication verifyCertificateUnidirectional"
  DCM-->>T: "Positive response authentication proof accepted"
  T->>DCM: "0x19 0x02 ReadDTCInformation"
  DCM->>FI: "Read-only DTC request"
  FI->>DEM: "Get DTC and freeze frame"
  DEM-->>FI: "DTC set with U0140-87 FTB 0x87"
  FI-->>DCM: "DTC data no actuator write"
  DCM-->>T: "Positive response DTC data"
  T->>DCM: "0x2E WriteDataByIdentifier safety calibration"
  DCM->>FI: "Privileged write attempt"
  FI-->>DCM: "Reject MPU protected no safety state write"
  DCM-->>T: "NRC 0x33 or 0x34 and security event logged"
  T->>DCM: "0x22 ReadDataByIdentifier EDR snapshot in secured session"
  DCM->>FI: "Authenticated EDR read request with sync status"
  FI->>EDR: "Read-only integrity checked snapshot"
  EDR-->>T: "Write-once evidence with timestamp sync status"
```

**Diagram 17 — `SWC-SY-FIDIAG` Diagnostic and Limp-Home State Machine** (traces `REQ-SAFE-DIAG-001`, `REQ-SAFE-CFG-002`).

```mermaid
stateDiagram-v2
  state "Default Session Read-Only" as DEF
  state "Extended Session Authenticated" as EXT
  state "Fault Injection Armed Bench Only" as FI
  state "Limp-Home Config View" as LIMP
  state "Denied Lockout" as DENY
  state "Evidence Retrieval Secured" as EVID
  [*] --> DEF
  DEF --> EXT : "0x10 0x03 and 0x29 Authentication OK"
  DEF --> DENY : "Privileged 0x2E or 0x31 attempt"
  EXT --> FI : "0x31 startRoutine standstill and bench coding OK"
  EXT --> LIMP : "0x22 read signed limp-home configuration"
  EXT --> EVID : "0x22 or 0x19 secured evidence readout"
  FI --> DEF : "Single-shot complete within timeout"
  FI --> DENY : "Unexpected reaction or timeout eFuse lockout"
  LIMP --> DEF : "Session timeout S3"
  EVID --> DEF : "Session timeout S3"
  DENY --> DEF : "Authorised reset and security event cleared"
```

**Failure modes and DTC/UDS:**

| Failure mode | Detection | Reaction | Symbolic DTC / UDS |
|---|---|---|---|
| Calibration or variant record CRC fault | Boot and runtime CRC check | Last-known-good calibration, inhibit OTA activation | `SY_SAFE_CFG_CRC`, NRC `0x22` on dependent routines |
| Bounded fault-injection timeout or unexpected reaction | Hardware test timeout `<= 20 ms` *(illustrative)* | Force hard-wired safe state, lock out routine until service reset | `SY_SAFE_FI_TIMEOUT`, `SY_SAFE_FI_UNEXPECTED` |
| Unauthenticated privileged write | `0x29` gate and MPU isolation | Reject, NRC `0x33`/`0x34`, timestamped security event | `SY_SAFE_FFI_DENIED` |
| Dem/NVM write or EDR CRC fault | Atomic CRC-checked update | Preserve last-known-good record, flag evidence degradation | `SY_SAFE_NVM_CRC`, `SY_EDR_STORAGE_FAULT` propagated from `ECU-SY-EDR` |
| Diagnostic session timeout or flood | S3 timer and token bucket *(assumption)* | Return to default session, rate-limit, no effect on supervision jitter | `SY_DCM_AUTH_DENIED` propagated from `ECU-SY-DCM` |

---

## 7. Module Design Contract, Code-Level Pattern and DFA (SWE.3 / SWE.4)

### 7.1 Module contract

| Module | Owner SWC | Interface | Internal state | Error handling |
|---|---|---|---|---|
| `SyE2eCheck` | `SWC-SY-HBMON` | `E2E_P04Check` + optional `SecOC_Verify` | Static `E2E_P04CheckStateType` per channel, debounce array, safe-default mask | Return `SY_E2E_OK`, `SY_E2E_DEGRADED`, `SY_E2E_LOST`; Dem event on transition |
| `SyDualState` | `SWC-SY-SAFEGATE` | `SyDualState_Write(command)` / `SyDualState_Read()` | `uint16 primary`, `uint16 inverted`, CRC16, bounded retry counter `<= 3` | On mismatch force inhibit, report `SY_SAFE_GATE_MISMATCH` |
| `SyFiSequencer` | `SWC-SY-FIDIAG` | `SyFi_Start(routineId)` / `SyFi_Tick()` | Static state enum, iteration counter `<= 1`, hardware deadline | On timeout force inhibit, lock out routine |

### 7.2 Code-level defensive pattern (SWE.4)

MISRA C:2025 / CERT C compliant constructs: static allocation only, bounded loops, explicit initialisation, dual-inverted safety enable check before any gate release, E2E status check before any safe-default clearance, Dem reporting on fault transition. Illustrative pattern *(illustrative)*:

```c
/* Static dual-inverted safety state: never writable from diagnostic plane. */
static uint16 sy_safe_primary;
static uint16 sy_safe_inverted;
static uint16 sy_safe_crc;

static boolean Sy_SafeStateValid(void)
{
    return ((sy_safe_primary == (uint16)(~sy_safe_inverted)) &&
            (sy_safe_crc == Sy_Crc16(&sy_safe_primary, sizeof(sy_safe_primary))));
}

static void Sy_SafeStateWrite(uint16 command)
{
    uint16 try_count = 0U;
    while (try_count < SY_MAX_WRITE_RETRY)   /* bounded loop, 3U (illustrative) */
    {
        sy_safe_primary = command;
        sy_safe_inverted = (uint16)(~command);
        sy_safe_crc = Sy_Crc16(&sy_safe_primary, sizeof(sy_safe_primary));
        if (Sy_SafeStateValid() == TRUE)
        {
            break;
        }
        try_count++;
    }
    if (Sy_SafeStateValid() == FALSE)
    {
        Sy_ForceHardWiredInhibit();          /* fail-safe without software arbitration */
        Dem_ReportErrorStatus(SY_SAFE_GATE_MISMATCH, DEM_EVENT_STATUS_FAILED);
    }
}
```

### 7.3 Dependent failure analysis and ASIL decomposition boundary

Per ISO 26262-9:2018 Clause 5, an ASIL D requirement may be decomposed only into permitted schemes — `ASIL D(D) + ASIL QM(D)`, `ASIL C(D) + ASIL A(D)`, or `ASIL B(D) + ASIL B(D)` — allocated to **sufficiently independent** elements; if independence fails, the original ASIL D is inherited by both elements. Random hardware failure metrics remain unchanged by decomposition. `ECU-SY-SAFE` implements the independent supervisor side of the D8 safety plane; decomposition claims against `HPC-ADAS` or `ZCU-*` are valid only with closed dependent failure analysis.

| Shared resource / coupling | Potential dependent failure | Control / independence argument | Verification |
|---|---|---|---|
| KL30 supply | Common-cause undervoltage disables monitor and monitored host | Independent KL30 branch with OR-ing and UV/OV supervision on island | `ITP-SAFE-001`, power fault injection |
| Clock / reset | Common clock drift or reset line stuck defeats lockstep and heartbeat | Local oscillator and independent reset/watchdog domain | `ITP-SAFE-001`, clock fault injection |
| CAN FD safety channel | Bus-off or flooding suppresses all heartbeats | Dedicated safety channel, bus-guardian plausibility, three-miss safe-state trip, IDS FFI | `ITP-SAFE-002`, `ATP-SAFE-004` |
| Software image / calibration | Identical defect or corrupt calibration in both channels | Diverse implementation, signed calibration with CRC and last-known-good fallback | `ATP-SAFE-008` |
| Key material / HSM | Compromised key forges SecOC heartbeat | HSM isolated keystore, monotonic freshness, revoked identity rejection via `ECU-SY-PKI` | `ATP-SAFE-004`, `ATP-SAFE-010` (D8 domain) |
| Combining / arbitration element | Monitor itself fails to assert safe state | Dual-inverted output storage, ADC readback, hardware watchdog as final independent backstop | `ITP-SAFE-001`, `UTP-SAFE-001` |

---

## 8. Calibration Ledger (Open Items)

All values below are *(illustrative)* or *(assumption)* pending OEM HARA/TARA, timing analysis and variant freeze. Ownership follows the D8 calibration ledger.

| Parameter | Current placeholder | Authority | Status |
|---|---|---|---|
| Heartbeat period / miss limit / FTTI | `20 ms` / `3` / `<= 80 ms` *(illustrative)* | OEM functional safety | Open |
| E2E DataID table and `MaxDeltaCounter` | Per-channel unique DataIDs, `2` *(illustrative)* | System architect | Open |
| SecOC freshness synchronisation and key rotation | Enabled per variant *(assumption)* | CSMS / TARA | Open |
| Limp-home speed, deceleration and timeout | `40 km/h`, `2.0 m/s2`, `120 s` *(illustrative)* | OEM vehicle dynamics + safety | Open |
| DTC/DFC numbering, freeze-frame DID list, EDR trigger thresholds | Symbolic names only | OEM diagnostics authority | Open |
| Fault-injection routine enablement and `0x29` authentication policy | Bench/EOL only *(assumption)* | CSMS + diagnostics authority | Open |
| SOTIF triggering-condition catalogue for MRM fallback | ODD exit / functional insufficiency list | SOTIF safety team | Open |

---

## Reality Cross-Check

- **Standards-backed:** ISO 26262-9:2018 Clause 5 / Table 1 decomposition schemes and Clause 7 dependent failure analysis; ISO 26262-6:2018 Clause 7.4.12 error-detection and error-handling mechanisms (range/plausibility checks, error detecting codes, program-flow and temporal monitoring by an external element, diverse redundancy, access violation control) and Annex D/E freedom-from-interference guidance; AUTOSAR E2E Profile 4 control fields (Length 16 bit, Counter 16 bit, CRC32 `0xF4ACFB13`, DataID 32 bit) and detectable communication faults; AUTOSAR CP `WdgM` Alive/Deadline/Logical supervision and AP `ara::phm` Alive/Deadline/Logical supervision with State Management and hardware watchdog fallback; ISO 21448:2022 SOTIF distinction between functional insufficiencies and ISO 26262 faults, and DDT fallback to a minimal risk condition.
- **Architectural reality:** in production E/E architectures an "independent safety island" is frequently a dedicated ASIL-D lockstep MCU or an isolated lockstep partition with its own supply and clock rather than a separate brand-named box; the canonical `ECU-SY-SAFE` naming denotes the architectural safety plane, not a mandated discrete hardware unit. `ECU-SY-EDR` is often co-located on the same tamper-evident island storage, while `ECU-SY-DCM` / `ECU-SY-DEM` / `ECU-SY-OTA` are distributed AUTOSAR software functions rather than single physical ECUs.
- **Important constraint from AUTOSAR:** E2E protection *detects* communication faults and reports status; it does not itself trigger reactions. The reaction (safe-default substitution and arbitration) must be implemented in the SWC, as `SWC-SY-HBMON` and `SWC-SY-SAFEGATE` do here. Similarly, AUTOSAR AP `ara::phm` notifies State Management and only escalates to a hardware watchdog reaction when State Management cannot handle the failure — on the independent island the hardware watchdog is the final backstop.
- **Contradictions / tensions resolved:** (1) a centralised HPC cannot own the ASIL-D safe-state gate because the TSN backbone is shared with non-safety traffic (G1/G4); (2) ASIL decomposition arithmetic alone does not grant independence — the DFA in Section 7.3 must close shared power, clock, bus and key coupling; (3) diagnostic DTC suspension must never mask a safety-plane latch; (4) SOTIF MRM hazards without a fault cannot be closed by E2E/watchdog mechanisms alone and need ODD/triggering-condition validation at vehicle level.
- **Unverified / open:** all numeric FTTI, current, power, temperature, debounce, limp-home and calibration values are *(illustrative)* or *(assumption)* pending OEM HARA, FMEDA, thermal and timing validation; no silicon FIT rates, SPFM/LFM/PMHF targets or OEM-specific numeric DTCs are asserted here.

---
`ECU-SY-SAFE` independent supervision and FFI containment respond to `W7-006`, `W7-007`, `W7-008`, `W1-019` and `W1-020` on memory/timing/control-flow interference and safety–cyber conflicts.

## References

1. ISO 26262-9:2018 — Road vehicles, functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5 requirements decomposition, Table 1 permitted ASIL decomposition schemes, Clause 6 coexistence, Clause 7 dependent failures) — <https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf> — accessed 2026-12-26.
2. ISO 26262-9:2018 — ISO catalogue entry — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
3. ISO 26262-6:2018 — Road vehicles, functional safety, Part 6: product development at the software level (Clause 6.4.1 software safety requirements, Clause 7.4.10-7.4.12 safety mechanisms, Annex D freedom from interference, Annex E dependent failure analysis) — <https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-6-2018.pdf> — accessed 2026-12-26.
4. ISO 26262-6:2018 — ISO catalogue entry — <https://www.iso.org/standard/68388.html> — accessed 2026-12-26.
5. AUTOSAR Classic Platform R24-11 — Specification of SW-C End-to-End Communication Protection Library (`E2E_P04Protect`/`E2E_P04Check`, `E2E_P04CheckStatusType`, `MaxDeltaCounter`, `DataID`) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf> — accessed 2026-12-26.
6. AUTOSAR FO — E2E Protocol Specification (Profile 4 control fields and detectable communication faults table) — <https://www.autosar.org/fileadmin/standards/R19-03/FO/AUTOSAR_PRS_E2EProtocol.pdf> — accessed 2026-12-26.
7. AUTOSAR Classic Platform R24-11 — Specification of Watchdog Manager (Alive, Deadline and Logical supervision) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf> — accessed 2026-12-26.
8. AUTOSAR Adaptive Platform R25-11 — Specification of Platform Health Management (notification to State Management, hardware watchdog reaction) — <https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf> — accessed 2026-12-26.
9. AUTOSAR Adaptive Platform R25-11 — Explanation of Adaptive Platform Design (Section 17.2 E2E protection for AP/CP communication) — <https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf> — accessed 2026-12-26.
10. ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF: functional insufficiency, triggering conditions, DDT fallback, minimal risk condition) — <https://cdn.standards.iteh.ai/samples/77490/d9843a45e11947e0aa79aaf2f00b65a8/ISO-21448-2022.pdf> — accessed 2026-12-26.
11. ISO 21448:2022 — ISO catalogue entry — <https://www.iso.org/standard/77490.html> — accessed 2026-12-26.
12. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
13. ISO 14229-1:2020 — Unified diagnostic services, application layer — <https://www.iso.org/standard/72439.html> — accessed 2026-12-26.
14. UN Regulation No. 155 [2025/5] consolidated text, EUR-Lex — <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> — accessed 2026-12-26.
15. AUTOSAR standards portal — <https://www.autosar.org/standards/> — accessed 2026-12-26.
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)
