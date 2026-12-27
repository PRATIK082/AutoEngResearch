# SWC-IF-MIC-MUTE

**Parent ECU:** `ECU-IF-MIC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-mic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-mic.md).

### 5.3 `SWC-IF-MIC-MUTE` — Hardware Mute Interlock & Diagnostics

**Responsibility:** Supervise the physical mute switch and hardware interlock, assert mute dominance on faults, drive `mic_mute_state` and recording indication, and host the UDS `0x29` / `0x27` and RXSWIN diagnostic gate. AUTOSAR **Classic (CP)** QM with safety/privacy interlock *(assumption)* on `ZCU-FL`. Traces `FR-MIC-003`, `SAF-MIC-001`, `SEC-MIC-001`..`004`, `DIAG-MIC-001`..`004`.

#### 5.3.1 Block architecture (Diagram 9 — `flowchart`)

```mermaid
flowchart TD
  SW["Physical mute switch"] --> HW["Hardware mute interlock"]
  MUTECMD["Authenticated mute state command"] --> GATE["0x29 and 0x27 diagnostic gate"]
  GATE --> HW
  HW --> PCM["A2B hardware PCM gate"]
  HW --> STATE["mic_mute_state publisher"]
  STATE --> IC["ECU-IF-IC and ECU-IF-DISP indication"]
  STATE --> SEC["ECU-SY-SOC IdsM events"]
  DIAG["OBD or DoIP tester"] --> GATE
  UCM["ECU-SY-OTA and RXSWIN register"] <--> GATE
  HW --> DEM["Dem DFC and gPTP snapshot"]
```

#### 5.3.2 Decision flowchart — mute dominance and fail-safe branch (Diagram 10 — `flowchart`)

Traces `SAF-MIC-001`, `SEC-MIC-001`, `DIAG-MIC-004`.

```mermaid
flowchart TD
  START["Mute command or switch event"] --> PHYS["Physical switch or fault asserts mute"]
  PHYS -- "Yes" --> MUTE["Fail-safe: hardware interlock ON regardless of software"]
  PHYS -- "No" --> AUTH["0x29 Authentication passed"]
  AUTH -- "No" --> DENY["Fail-safe: hold mute and emit security event"]
  AUTH -- "Yes" --> TEST["0x31 self-test or 0x2E policy write"]
  TEST -- "Forces mute OFF" --> REJ["Fail-safe: reject and report U3000"]
  TEST -- "Valid" --> REL["Release hardware mute"]
  MUTE --> IND["Assert mic_mute_state = MUTED and clear recording indication"]
  REL --> IND2["Assert mic_mute_state = LIVE and recording indication"]
  DENY --> END["End"]
  REJ --> END
  IND --> END
  IND2 --> END
```

#### 5.3.3 Interaction sequence — authenticated diagnostic and mute bypass attempt (Diagram 11 — `sequenceDiagram`)

Traces `UC-MIC-005`, `SEC-MIC-001`, `DIAG-MIC-003`.

```mermaid
sequenceDiagram
  participant TST as "OBD or DoIP tester"
  participant MUTE as "SWC-IF-MIC-MUTE"
  participant SEC as "ECU-SY-SEC and ECU-SY-SOC"
  participant UCM as "ECU-SY-OTA and UCM"
  participant IC as "ECU-IF-IC and ECU-IF-DISP"
  TST->>MUTE: "0x2E attempt to disable hardware mute"
  MUTE->>SEC: "Check 0x29 Authentication state"
  SEC-->>MUTE: "Not authenticated"
  MUTE-->>TST: "Negative response 0x33"
  MUTE->>SEC: "gPTP-stamped mute-bypass security event"
  TST->>MUTE: "0x29 Authentication APCE"
  SEC-->>MUTE: "Authenticated"
  TST->>MUTE: "0x22 RXSWIN DID and 0x19 DFC"
  MUTE->>UCM: "Read per-approval RXSWIN register"
  UCM-->>MUTE: "Signed RXSWIN mapping"
  MUTE-->>TST: "RXSWIN and DFC snapshot"
  MUTE->>IC: "Recording indication state"
```

#### 5.3.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR CP `SWC-IF-MIC-MUTE`, QM with hardware interlock *(assumption)*, `ZCU-FL` | D5 §6 + *(assumption)* |
| Inputs | Physical mute switch, A2B fault mask, UDS requests, RXSWIN register, `0x29` / `0x27` auth state | [R5][R6] |
| Outputs | Hardware PCM gate, `mic_mute_state`, recording indication, IdsM events, DFC snapshots | D5 §6 signal set |
| Scheduling | Hardware interlock continuous *(combinational / ISR)*; 100 ms state publication *(illustrative)* | *(assumption)* |
| Calibration | Mute-to-PCM gate 1 ms *(illustrative)*, indication latency 500 ms *(illustrative)*, `0x27` HMAC-SHA256 fallback *(assumption)* | *(illustrative)* + [R5] |
| Failure modes / DTC | Pod / mic fault `B22A1` *(illustrative)*; mute bypass attempt `U3000` *(illustrative)*; internal fault `B1342` *(illustrative)*; lost `power_mode` `U0100` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85`; `0x27` SecurityAccess and `0x29` Authentication are distinct services in [R5]; `0x31` never forces mute OFF; `0x85` never masks security events | [R5][R4] |

### 5.4 Shared diagnostic and DTC/UDS matrix

| Service / DTC | Pairing SWC | Gate / interlock | Source / marker |
|---|---|---|---|
| `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85`, `0x86` | `SWC-IF-MIC-MUTE` (server) with `BEAM` / `VAD` providers | `0x29` before `0x2E` / `0x31` / `0x14`; `0x27` fallback *(assumption)*; `0x31` never forces mute OFF; `0x85` never masks mute-bypass events | [R5][R2] |
| `B22A1` Mic pod open/short or A2B link fault | `BEAM` / `MUTE` | Segment isolation and ANC mute request | *(illustrative OEM assignment)* |
| `U0100` Lost communication with `ECU-EN-PWR` / `ECU-IF-AUD` | `BEAM` / `VAD` | E2E deadline timeout; PCM gated to safe state | *(illustrative OEM assignment)* |
| `B1342` ECU internal fault | All three SWCs | Dem immediate latch and mute dominance | *(illustrative OEM assignment)* |
| `U3000` Policy violation / unauthorised consumer | `VAD` / `MUTE` | Security-event log to `ECU-SY-SOC` | *(illustrative OEM assignment)* |

**ISO 15118 / RXSWIN OBD note:** [ISO 15118-20:2022 + Amd 1:2026](https://www.iso.org/standard/77845.html) governs EV charging communication and does **not** apply to cabin microphone diagnosis; RXSWIN is a separate UN R156 01-series obligation exposed via UDS `0x22` DID on the OBD/DoIP interface [R6].

---

## 6. Open calibration ledger

1. OEM TARA and privacy assessment (EU 2016/679) sign-off on recording indication, cloud ASR consent and hardware mute dominance [R3][R4][R8].
2. A2B daisy-chain node count (<= 16 for AD2437-class / <= 15 m per span for AD242x-class), 48 kHz main sync, < 50 µs transport, 16-bit control CRC, cable length and segment-break fault-isolation strategy across `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` [R1].
3. VAD SNR threshold, wake-word pre-gate and beamforming geometry per variant *(assumption today)*.
4. FFI evidence for QM microphone processing against ASIL-B warning chimes and `ECU-IF-ECL` eCall audio [R7].
5. Mute-switch polarity, latch architecture and diagnostic DID/RID numeric allocation with `ECU-SY-DEM` [R5].
6. Per-approval RXSWIN register, OBD DID read path, manipulation protection and UCM A/B rollback proof [R6].
7. Quiescent-current allocation for `ZCU-FL` stay-alive and pod power-down policy.
8. LIN local pod fault and mute-switch diagnostic matrix with `ECU-IF-AUD` [R2].

---

## Reality Cross-Check

| Claim | Primary-source basis | Limitation / reality gap |
|---|---|---|
| A2B is a single-main multi-subordinate daisy-chain with 48 kHz main sync, < 50 µs deterministic transport and 16-bit control CRC; AD242x spans are <= 15 m and AD2437 supports <= 16 nodes | [R1] (accessed 2026-12-26) | The 01c "ring" topology and "< 10 ms audio buffer" conflated topology with buffering; corrected in D5 GAP-D5-05 / GAP-D5-06; exact node count and cable plan remain OEM calibration |
| ISO/SAE 21434:2021 and UN R155 [2025/5] require TARA, CSMS and continual monitoring with forensic data for privacy and tamper threats | [R3][R4] (accessed 2026-12-26) | Hardware mute interlock and recording indication are architectural privacy selections *(assumption)*; neither standard prescribes a specific switch circuit |
| ISO 14229-1:2026 Edition 4 retains `0x29` Authentication alongside `0x27` SecurityAccess; UN R156 01 series (in force 2026-06-04) requires dedicated per-approval RXSWIN readable at least via OBD | [R5][R6] (accessed 2026-12-26) | DID/RID numbers, DTC codes and `0x27` seed/key algorithm are *(illustrative OEM assignments)* |
| EU 2016/679 (GDPR) governs personal voice-data processing and supports privacy-by-design recording indication and explicit cloud-export authorisation | [R8] (accessed 2026-12-26) | Legal compliance depends on OEM consent UX and back-end retention policy outside this dossier |
| `G2` placement and three-SWC refinement match the canonical catalogue and D5 domain derivation | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D5 domain](../domains/05-infotainment-connectivity-hmi.md) (2026-12-26) | All latency, power and QM/FFI budgets are *(illustrative / assumption)* pending OEM measurement |

---

## References

1. `[R1]` [A2B AD2426/27/28 datasheet](https://www.analog.com/media/en/technical-documentation/data-sheets/ad2426-ad2427-ad2428.pdf), [A2B 1.0 solutions](https://analog.com/en/solutions/a2b-audio-bus/a2b-audio-bus-solutions.html), [A2B applications](https://www.analog.com/en/resources/analog-dialogue/articles/the-a-to-z-of-a2b-applications.html), [A2B generations](https://audioxpress.com/article/a2b-automotive-audio-bus-ten-years-and-three-generations) — accessed 2026-12-26.
2. `[R2]` AUTOSAR, [CP R24-11 SWS Communication](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_COM.pdf), [AP R24-11 Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [AP R24-11 Communication Management](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf) — accessed 2026-12-26.
3. `[R3]` ISO, [ISO/SAE 21434:2021 — Cybersecurity engineering](https://www.iso.org/standard/70918.html) — accessed 2026-12-26.
4. `[R4]` European Union, [UN Regulation No. 155 [2025/5] — CSMS](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) — accessed 2026-12-26.
5. `[R5]` ISO, [ISO 14229-1:2026 — Unified diagnostic services, Part 1: Application layer (Edition 4)](https://www.iso.org/standard/87962.html) — accessed 2026-12-26.
6. `[R6]` UNECE, [UN Regulation No. 156 01 series — WP.29-2025-142 (RXSWIN `7.1.1.3`, `7.1.4`, `7.2.1.2`, Annex 1 OBD readability)](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) — accessed 2026-12-26.
7. `[R7]` ISO, [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (Clause 7 dependent failures)](https://www.iso.org/standard/68391.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) — accessed 2026-12-26.
8. `[R8]` European Union, [Regulation (EU) 2016/679 (GDPR)](https://eur-lex.europa.eu/eli/reg/2016/679/oj), [ISO 15005:2017](https://www.iso.org/standard/69238.html?browse=tc) — accessed 2026-12-26.
9. `[R9]` ISO, [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) and [Amd 1:2026](https://www.iso.org/standard/87920.html) (charging scope note only), [ISO 21448:2022 SOTIF](https://www.iso.org/standard/77490.html) — accessed 2026-12-26.
