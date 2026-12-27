# SWC-IF-MFM-ROUTE

**Parent ECU:** `ECU-IF-MFM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-mfm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-mfm.md).

### 5.3 `SWC-IF-MFM-ROUTE` — Zone Routing & A2B Chime Reroute

**Responsibility:** Map audio zones onto the A2B single-main daisy-chain through `ECU-IF-AUD`, request chime reroute on segment break and ANC mute on microphone fault, and report `a2b_link_state`. AUTOSAR **Adaptive (AP)** QM on `HPC-COCKPIT`. Traces `FR-MFM-004`, `SAF-MFM-002`, `IF-MFM-003`, `DIAG-MFM-002`.

#### 5.3.1 Block architecture (Diagram 9 — `flowchart`)

```mermaid
flowchart TD
  FOCUS["audio_focus_token and duck_req"] --> ZONE["Zone and stream router"]
  SESS["media_session and zone list"] --> ZONE
  A2B["ECU-IF-AUD a2b_link_state and pod_fault_mask"] --> HEALTH["Segment health evaluator"]
  HEALTH --> ZONE
  ZONE --> AUD["ECU-IF-AUD A2B main daisy-chain"]
  AUD --> AMP["ECU-IF-AMP and ECU-IF-ANC"]
  HEALTH -- "Segment break" --> RER["Fail-safe: chime reroute and ANC mute request"]
  RER --> AUD
  RER --> DEM["Dem DFC B2573 and gPTP snapshot"]
```

#### 5.3.2 Decision flowchart — A2B routing and fail-safe branch (Diagram 10 — `flowchart`)

Traces `FR-MFM-004`, `IF-MFM-003`, `SAF-MFM-002`; reflects single-main daisy-chain topology [R3].

```mermaid
flowchart TD
  START["Zone audio route request"] --> E2E["audio_focus_token E2E valid"]
  E2E -- "No" --> FS["Fail-safe: mute QM stream and hold safety chime route"]
  E2E -- "Yes" --> LINK["a2b_link_state healthy"]
  LINK -- "No" --> RER["Fail-safe: request chime reroute and ANC mute"]
  LINK -- "Yes" --> ZONE["Map stream to A2B TDMA zone"]
  ZONE --> SAF["Safety chime present"]
  SAF -- "Yes" --> PRIO["Force chime to top A2B slot"]
  SAF -- "No" --> NORM["Route QM media within zone budget"]
  RER --> DEM["Latch DFC B2573"]
  FS --> END["End"]
  PRIO --> END
  NORM --> END
  DEM --> END
```

#### 5.3.3 Interaction sequence — segment-break chime reroute (Diagram 11 — `sequenceDiagram`)

Traces `UC-MFM-004`, `IF-MFM-003`, `DIAG-MFM-002`.

```mermaid
sequenceDiagram
  participant ROUTE as "SWC-IF-MFM-ROUTE"
  participant AUD as "ECU-IF-AUD"
  participant AMP as "ECU-IF-AMP"
  participant ANC as "ECU-IF-ANC"
  participant DEM as "ECU-SY-DEM"
  AUD->>ROUTE: "a2b_link_state = SEGMENT_BREAK with pod_fault_mask"
  ROUTE->>ROUTE: "Evaluate safety chime zone"
  ROUTE->>AUD: "Request chime reroute around broken segment"
  ROUTE->>ANC: "Request ANC mute on mic fault"
  AUD->>AMP: "Route chime to surviving daisy-chain branch"
  ROUTE->>DEM: "Latch DFC B2573 with gPTP snapshot"
  Note over ROUTE,AMP: "A2B is a single-main daisy-chain and not a ring"
```

#### 5.3.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR AP `SWC-IF-MFM-ROUTE`, QM, `HPC-COCKPIT` | D5 §6 + *(assumption)* |
| Inputs | `audio_focus_token`, `duck_req`, `media_session`, `a2b_link_state`, `pod_fault_mask` | [R3] + D5 §5.10 |
| Outputs | Zone route commands to `ECU-IF-AUD`, chime-reroute and ANC-mute requests, Dem events | D5 §6 signal set |
| Scheduling | 10 ms zone-route supervision *(illustrative)*; event-driven reroute on segment break | *(illustrative)* |
| Calibration | A2B TDMA slot map, 48 kHz main sync, < 50 µs transport, 16-bit control CRC [R3], zone priority weights | [R3] + *(assumption)* |
| Failure modes / DTC | A2B link or speaker path fault `B2573` *(illustrative)*; lost `audio_focus_token` `U0100` *(illustrative)*; internal fault `B1342` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x19` DFC + `a2b_link_state` snapshot; `0x31` ducking loopback requires `0x29` and aborts during safety announcement | [R8] + *(assumption)* |

### 5.4 Shared diagnostic and DTC/UDS matrix

| Service / DTC | Pairing SWC | Gate / interlock | Source / marker |
|---|---|---|---|
| `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85`, `0x86` | `SWC-IF-MFM-ROUTE` (server) with `FOCUS` / `SESSION` providers | `0x29` before `0x2E` / `0x31` / `0x14`; `0x27` fallback *(assumption)*; `0x31` aborts during safety announcement; `0x85` never masks safety-audio DFCs | [R7][R8] |
| `U0100` Lost communication with `ECU-IF-AUD` / `ECU-IF-CDC` | `FOCUS` / `ROUTE` | E2E deadline timeout; QM media muted and safety chime retained | *(illustrative OEM assignment)* |
| `U2101` Software / variant focus-map incompatible | `SESSION` / `ROUTE` | Coding mismatch or RXSWIN register divergence | *(illustrative OEM assignment)* |
| `B1342` ECU internal fault | All three SWCs | Dem immediate latch and safe mute state | *(illustrative OEM assignment)* |
| `B2573` Speaker / A2B route fault | `ROUTE` | Chime reroute around broken segment | *(illustrative OEM assignment)* |
| `U3000` Focus starvation or token policy violation | `FOCUS` / `SESSION` | Security-event log to `ECU-SY-SOC` | *(illustrative OEM assignment)* |

**ISO 15118 / RXSWIN OBD note:** [ISO 15118-20:2022 + Amd 1:2026](https://www.iso.org/standard/77845.html) governs EV charging EVCC<->SECC communication and does **not** apply to cabin audio focus; RXSWIN is a separate UN R156 01-series obligation exposed via UDS `0x22` DID on the OBD/DoIP interface [R6].

---

## 6. Open calibration ledger

1. OEM TARA sign-off on guest VSS/VISS focus authorisation, `0x29` / `0x27` coexistence and token-lease parameters [R2][R6][R8].
2. ISO 15005 dialogue-priority table and NHTSA visual-manual glance acceptance alignment *(assumption today)* [R1][R5].
3. A2B single-main daisy-chain node count, 48 kHz main sync, < 50 µs transport, 16-bit control CRC, cable length and segment-break chime-reroute strategy across `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` [R3].
4. FFI evidence for QM focus/media saturation against ASIL-B tell-tale chimes and `ECU-IF-ECL` emergency audio [R9].
5. Measured `duck_req` latency and focus-contention tie-break timing under worst-case cockpit CPU load.
6. UN R10 07-series para 3.1.8 RF statement and 20 MHz-6000 MHz immunity for the cockpit assembly [R4].
7. Diagnostic DID/RID numeric allocation, DTC OEM encoding and per-approval RXSWIN register / OBD DID read path [R6][R8].
8. Shed order and cranking dip thresholds with `ECU-EN-PWR` retaining warning audio and cluster surfaces last.

---

## Reality Cross-Check

| Claim | Primary-source basis | Limitation / reality gap |
|---|---|---|
| ISO 15005:2017 supplies dialogue-management priority principles for safety announcement pre-emption; NHTSA visual-manual guidelines inform glance timing | [R1][R5] (accessed 2026-12-26) | Neither fixes a 50 ms ducking budget or numeric priority order; all timing and tie-break rules are *(illustrative / assumption)* |
| A2B is a single-main multi-subordinate daisy-chain with 48 kHz main sync, < 50 µs deterministic transport and 16-bit control CRC; segment-break reroute replaces 01c's ring assumption | [R3] (accessed 2026-12-26) | Node count, cable spans and reroute branch availability remain OEM harness calibration (D5 CAL-D5-04) |
| AUTOSAR AP R24-11 Communication Management, Automotive API Gateway VSS/VISS, Firewall and IdsM provide the authorisation and event-reporting mechanisms for QM cockpit guests | [R2][R7] (accessed 2026-12-26) | Concrete VSS signal list and permission matrix require OEM/TARA calibration |
| UN R10 07 series (in force 2025-06-12) sets para 3.1.8 RF statement requirements and 20 MHz-6000 MHz radiated immunity for vehicle installations | [R4] (accessed 2026-12-26) | MFM adds no RF transmitter; exact cockpit RF coexistence is delegated to `ECU-IF-WIFI` / `ECU-IF-TEL` |
| ISO 14229-1:2026 Edition 4 retains `0x29` Authentication alongside `0x27` SecurityAccess; UN R156 01 series (in force 2026-06-04) requires dedicated per-approval RXSWIN readable at least via OBD | [R6][R8] (accessed 2026-12-26) | DID/RID numbers, DTC codes and `0x27` seed/key algorithm are *(illustrative OEM assignments)* |
| `G3` placement and three-SWC refinement match the canonical catalogue and D5 domain derivation | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D5 domain](../domains/05-infotainment-connectivity-hmi.md) (2026-12-26) | CPU/RAM budgets, ASIL/FFI split and all latency figures are *(illustrative / assumption)* pending OEM HARA and measurement |

---

## References

1. `[R1]` ISO, [ISO 15005:2017 — Road vehicles, dialogue management principles and compliance procedures](https://www.iso.org/standard/69238.html?browse=tc), [ISO 15008:2017 — In-vehicle visual presentation](https://www.iso.org/standard/62784.html?browse=tc) — accessed 2026-12-26.
2. `[R2]` AUTOSAR, [AP R24-11 Automotive API Gateway](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf), [Specification of Firewall](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Firewall.pdf), [Specification of Update and Configuration Management](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) — accessed 2026-12-26.
3. `[R3]` [A2B AD2426/27/28 datasheet](https://www.analog.com/media/en/technical-documentation/data-sheets/ad2426-ad2427-ad2428.pdf), [A2B 1.0 solutions](https://analog.com/en/solutions/a2b-audio-bus/a2b-audio-bus-solutions.html), [A2B applications](https://www.analog.com/en/resources/analog-dialogue/articles/the-a-to-z-of-a2b-applications.html), [A2B generations](https://audioxpress.com/article/a2b-automotive-audio-bus-ten-years-and-three-generations) — accessed 2026-12-26.
4. `[R4]` UNECE, [UN Regulation No. 10, 07 series of amendments (in force 2025-06-12)](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf), [WP.29/2024/90 authentic amendment text](https://unece.org/sites/default/files/2025-01/ECE-TRANS-WP.29-2024-90e_1.pdf), [R10 para 3.1.8 RF statement](https://unece.org/sites/default/files/2021-05/R010r6am1e.pdf) — accessed 2026-12-26.
5. `[R5]` NHTSA, [Visual-Manual Driver Distraction Guidelines for In-Vehicle Electronic Devices](https://federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices) — accessed 2026-12-26.
6. `[R6]` UNECE, [UN Regulation No. 156 01 series — WP.29-2025-142 (RXSWIN `7.1.1.3`, `7.1.4`, `7.2.1.2`, Annex 1 OBD readability)](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), [UN Regulation No. 155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) — accessed 2026-12-26.
7. `[R7]` AUTOSAR, [AP R24-11 Communication Management](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf), [Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) — accessed 2026-12-26.
8. `[R8]` ISO, [ISO 14229-1:2026 — Unified diagnostic services, Part 1: Application layer (Edition 4)](https://www.iso.org/standard/87962.html) — accessed 2026-12-26.
9. `[R9]` ISO, [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (Clause 7 dependent failures)](https://www.iso.org/standard/68391.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) — accessed 2026-12-26.
10. `[R10]` ISO, [ISO 21448:2022 — SOTIF](https://www.iso.org/standard/77490.html), [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) and [Amd 1:2026](https://www.iso.org/standard/87920.html) (charging scope note only) — accessed 2026-12-26.
