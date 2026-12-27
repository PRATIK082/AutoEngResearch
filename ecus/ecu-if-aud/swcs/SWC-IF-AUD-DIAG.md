# SWC-IF-AUD-DIAG

**Parent ECU:** `ECU-IF-AUD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-aud.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-aud.md).

### 5.4 `SWC-IF-AUD-DIAG` — Diagnostics, Routine Interlock and VSS/VISS Agent

**Block architecture (Diagram D10).** Traces `REQ-IF-AUD-D01`–`D03`, `REQ-IF-AUD-SEC01`, `REQ-IF-AUD-SEC03`. `ara::diag` hosts a per-SoftwareCluster UDS server over DoIP ISO 13400-2 and SOVD over HTTPS/TLS [R2]; `R_SweepGuard` aborts `0x31` speaker-sweep when safety-relevant drive state is active; `R_VissPublish` exposes read-only `audio_focus_state` through the AUTOSAR AP R24-11 VSS/VISS gateway [R5][R6].

```mermaid
flowchart LR
  TST["Workshop tester over DoIP"] --> DD["R_DiagDispatch UDS ISO 14229-1"]
  DD --> AUTH{"0x29 Authentication passed"}
  AUTH -- "No" --> DENY["Deny 0x2E and 0x31 and report IdsM event"]
  AUTH -- "Yes" --> SG["R_SweepGuard drive-state interlock"]
  SG --> DEM["ECU-SY-DEM DTC and RXSWIN"]
  APP["QM media app"] --> GW["VSS VISS gateway"]
  GW --> PUB["R_VissPublish audio_focus_state"]
  PUB --> SOC["ECU-SY-SOC security event log"]
```

**Decision flowchart with fail-safe branch (Diagram D11).** Traces `REQ-IF-AUD-D02`, `REQ-IF-AUD-SEC03`.

```mermaid
flowchart TD
  REQ["Diagnostic service request"] --> AUTH{"0x29 Authentication valid"}
  AUTH -- "No" --> DENY["Fail-safe deny by default and IdsM event"]
  AUTH -- "Yes" --> SVC{"0x2E or 0x31 requested"}
  SVC -- "No read only" --> READ["Serve 0x22 DID and 0x19 DTC snapshot"]
  SVC -- "Yes" --> PARK{"PARK and no latched warning chime"}
  PARK -- "No" --> ABORT["Abort routine and retain ASIL-A chime events"]
  PARK -- "Yes" --> EXEC["Execute dual-bank write or speaker sweep"]
  DENY --> SOC["gPTP security event to ECU-SY-SOC"]
  ABORT --> SOC
```

**Sequence diagram (Diagram D12).** Authenticated speaker sweep, abort interlock and RXSWIN read (traces `UC-IF-AUD-06`, `REQ-IF-AUD-D02`).

```mermaid
sequenceDiagram
  participant TST as "Workshop tester"
  participant DIAG as "SWC-IF-AUD-DIAG"
  participant DUCK as "SWC-IF-AUD-DUCK"
  participant DEM as "ECU-SY-DEM"
  participant SOC as "ECU-SY-SOC"
  TST->>DIAG: 0x29 Authentication
  DIAG-->>TST: Authentication ok
  TST->>DIAG: 0x31 Speaker sweep routine
  DIAG->>DUCK: Check PARK and warning-chime latch
  DUCK-->>DIAG: Drive state active and chime latched
  DIAG-->>TST: Routine aborted with conditionsNotCorrect
  DIAG->>SOC: gPTP-stamped interlock event
  TST->>DIAG: 0x22 read F190 F195 and RXSWIN DID
  DIAG->>DEM: Read version and integrity validation data
  DIAG-->>TST: Return signed RXSWIN record
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_UdsReq` | In | UDS ISO 14229-1 over DoIP / SOVD | Service PDU | Event | `0x29` Authentication (`0x27` legacy SecurityAccess separate) |
| `CH_DriveState` | In | `power_mode`, `veh_speed`, `chime_latch` | Enum, km/h, bool | 20 ms | E2E from `ECU-IF-CDC` |
| `CH_DemStore` | Out | DTC `B2573` / `U0100` / `B1342` + snapshot | Struct | Event | gPTP timestamp |
| `CH_VissFocus` | Out | `audio_focus_state` via VSS/VISS | JSON over TLS | Event | Authorisation claims [R5] |

**Scheduling and calibration.** 20 ms cyclic *(illustrative)* plus event driven; diagnostic session activation < 2 s *(illustrative)*. Calibration: `0x85` never suppresses ASIL-A chime events *(assumption policy)*; RXSWIN DID readable over OBD per UN R156 para 7.2.1.2.2 [R12].

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Unauthorised `0x2E` / `0x31` | `0x29` Authentication check | Reject request; security event | `U2101` + security event | `0x19` security-event read |
| Routine executed while driving | `R_SweepGuard` drive-state interlock | Abort before actuator excitation | `U3000` | `0x31` negative response `conditionsNotCorrect` |
| Interrupted zone coding | Dual-bank commit and UCM check | Roll back to last verified zone map | `U3000` | `0x22` RXSWIN read; `0x10` extended session |

---

## 6. End-to-End Timing and Safe-State Summary

```mermaid
sequenceDiagram
  participant ISL as "ECU-IF-IC safety island"
  participant AUD as "ECU-IF-AUD"
  participant A2B as "A2B single-main daisy-chain"
  participant AMP as "ECU-IF-AMP ZCU-RR"
  participant DEM as "ECU-SY-DEM"
  ISL->>AUD: chime_req with CRC and counter
  AUD->>AUD: E2E verify and ISO 15005 priority within 2 ms illustrative
  AUD->>AUD: Duck media within 10 ms illustrative total
  AUD->>A2B: Inject chime PCM with 16-bit control CRC
  A2B->>AMP: Deterministic transport under 50 us at 48 kHz sourced
  Note over AUD,AMP: "On daisy-chain break downstream nodes isolate and upstream chime group is retained"
  A2B->>DEM: Latch B2573 with a2b_chain_state snapshot
```

End-to-end acoustic budget *(illustrative pending OEM HARA)*: E2E `chime_req` verification ≤ 2 ms → focus arbitration ≤ 2 ms → DSP ducking/mix ≤ 5 ms → A2B transport < 50 µs at 48 kHz [R15] → class-D amplifier output *(assumption)*; total DSP-to-A2B-emission < 10 ms *(illustrative)*. Bus transport and DSP buffering are tracked separately per GAP-D5-06. All values remain open calibration items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-AUD` | Open gap / action |
|---|---|---|---|
| A2B is a single-main daisy-chain, not a ring; transport is < 50 µs at 48 kHz with 16-bit control CRC | AD2426/27/28 datasheet and A2B generations overview [R15]; GAP-D5-05, GAP-D5-06 | `SWC-IF-AUD-A2BTX` models break isolation and upstream chime failover; DSP buffer target < 10 ms is separate from sourced bus transport | Verify AD242x vs AD2437 node/length limit per variant and measure daisy-chain break recovery |
| Acoustic warning driver safety allocation is not set by public sources | Public cluster audio-driver ASIL-A example *(production illustration only)*; ISO 26262-9:2018 [R14] | ASIL-A(A) chime gate with QM(B) mixer is *(illustrative pending OEM HARA)*; FFI and dependent-failure evidence required | Complete OEM HARA and DSP memory/budget FFI campaign before claiming decomposition |
| ISO 15005 governs acoustic warning priority; ISO 15008 governs visual focus indication | ISO 15005:2017 [R7], ISO 15008:2017 [R8], ISO 16505:2019/Amd 1:2021 [R9] | Strict chime priority table and legible focus state included; 10 ms ducking and 50 ms touch budgets are *(illustrative)* | Validate warning audibility and visual indication in vehicle per ISO compliance procedures |
| UN R10 07-series extends immunity to 6 GHz and tests eCall before/during/after irradiation | UN R10 07 series [R10]; consolidated EUR-Lex 2026/2583 | A2B main node and chime path covered by 20 MHz–6 GHz immunity requirement; eCall audio stays autonomous from QM mixer | Run ALSE/BCI immunity with active warning chime and complete paragraph 3.1.8 RF statement |
| ISO 15118-20 charging status is read-only, not a cockpit audio control channel | ISO 15118-20:2022/Amd 1:2026 [R17] | Charging confirmation chime is consumed via `HPC-CENTRAL`; TLS 1.3 credentials and charging control stay with `ECU-EN-ISO15118` | Confirm no charging-command path exists over VSS/VISS or SOME/IP |
| AUTOSAR AP R24-11 VSS/VISS gateway protects non-AUTOSAR media clients | AUTOSAR AP R24-11 Automotive API Gateway [R5], Firewall/IdsM [R6] | `audio_focus_state` published with deny-by-default authorisation and security-event reporting | Confirm concrete VISS focus-node schema and variant role claims |

---

## References

1. `[R1]` AUTOSAR Adaptive Platform R24-11 — Release Overview (IEEE 1722 signal-service translation, transport fault conditions, MACsec, DDS) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf — accessed 2026-12-26.
2. `[R2]` AUTOSAR Adaptive Platform R24-11 — Specification of Diagnostics (UDS ISO 14229-1, DoIP ISO 13400-2, SOVD, SoftwareCluster diagnostic servers, authorization, SecurityEvents) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26.
3. `[R3]` AUTOSAR Adaptive Platform R24-11 — Specification of Update and Configuration Management (version reporting, resource check, validation, rollback) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
4. `[R4]` AUTOSAR Adaptive Platform R24-11 — Specification of Communication Management (SOME/IP, DDS, MACsec, E2E protection) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
5. `[R5]` AUTOSAR Adaptive Platform R24-11 — Specification of Automotive API Gateway (VSS/VISS data-centric API for non-AUTOSAR clients, authorisation) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf — accessed 2026-12-26.
6. `[R6]` AUTOSAR Adaptive Platform R24-11 — Specification of Firewall and Specification of IdsM — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Firewall.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_IdsM.pdf — accessed 2026-12-26.
7. `[R7]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
8. `[R8]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
9. `[R9]` ISO 16505:2019/Amd 1:2021 — Camera-monitor systems safety, ergonomics and performance (applicable to HMI surfaces presenting regulated mirror views) — https://www.iso.org/standard/72000.html · https://www.iso.org/standard/79475.html — accessed 2026-12-26.
10. `[R10]` UN Regulation No. 10, 07 series of amendments (in force 2025-06-12; consolidated EUR-Lex 2026/2583) — vehicle/ESA EMC immunity 20 MHz–6 GHz, eCall immunity and paragraph 3.1.8 RF statement — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf · https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng — accessed 2026-12-26.
11. `[R11]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202500005 — accessed 2026-12-26.
12. `[R12]` UN Regulation No. 156 — Software update and software update management system (RXSWIN via OBD, rollback/safe state) — https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf — accessed 2026-12-26.
13. `[R13]` ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering (TARA) — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
14. `[R14]` ISO 26262-9:2018 — Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9, 5.4.10, Clauses 6–7 FFI and dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
15. `[R15]` A2B single-main multi-subordinate automotive audio bus — AD2426/27/28 datasheet and A2B generations overview (50 Mbps, < 50 µs at 48 kHz, 16-bit control CRC, daisy-chain) — https://www.analog.com/media/en/technical-documentation/data-sheets/ad2426-ad2427-ad2428.pdf · https://audioxpress.com/article/a2b-automotive-audio-bus-ten-years-and-three-generations — accessed 2026-12-26.
16. `[R16]` ISO 16750-2 cold-crank example (2.8 V for 15 ms before recovery to 6 V) — https://www.analog.com/en/resources/technical-articles/dont-get-cold-feet-with-your-asilb-coldcrank-specifications.html — accessed 2026-12-26.
17. `[R17]` ISO 15118-20:2022 + ISO 15118-20:2022/Amd 1:2026 — Vehicle to grid communication interface, 2nd generation network and application layer requirements (TLS 1.3 for every session, bidirectional power transfer) — https://www.iso.org/standard/77845.html · https://www.iso.org/standard/87920.html — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).
