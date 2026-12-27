# SWC-IF-DISP-PRIO

**Parent ECU:** `ECU-IF-DISP`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-disp.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-disp.md).

### 5.3 `SWC-IF-DISP-PRIO` — Surface Priority Arbiter

**Responsibility:** Evaluate `surface_prio` across ADAS take-over cues, regulatory tell-tales, eCall fault lamp and QM media/navigation, suppress stale E2E frames, and command demotion of QM layers. AUTOSAR **Adaptive (AP)** ASIL-B *(illustrative)* on `HPC-COCKPIT`. Traces `FR-DISP-002`, `SAF-DISP-002`, `IF-DISP-004`, `SEC-DISP-001`.

#### 5.3.1 Block architecture (Diagram 10 — `flowchart`)

```mermaid
flowchart TD
  TEL["ECU-IF-IC tell-tale_req"] --> E2E["E2E CRC counter deadline gate"]
  AR["HPC-ADAS ar_overlay and mrm_state"] --> E2E
  ECL["ECU-IF-ECL ecall_fault_lamp"] --> E2E
  QM["ECU-IF-ICU and ECU-IF-RSE media"] --> TBL["Static priority table"]
  E2E --> TBL
  TBL --> ARB["Priority arbiter and pre-emption"]
  ARB --> COMP["surface_prio to SWC-IF-DISP-COMP"]
  ARB --> MFM["duck_req to ECU-IF-MFM"]
  E2E -- "Invalid frame" --> SUP["Fail-safe: suppress stale surface and request fallback"]
  SUP --> COMP
```

#### 5.3.2 Decision flowchart — priority arbitration and fail-safe branch (Diagram 11 — `flowchart`)

Traces `FR-DISP-002`, `IF-DISP-004`, `SAF-DISP-002`.

```mermaid
flowchart TD
  START["Surface priority request"] --> E2E["CRC counter deadline valid"]
  E2E -- "No" --> FS["Fail-safe: suppress stale surface and assert safe pattern"]
  E2E -- "Yes" --> REG["Regulatory or ADAS safety surface"]
  REG -- "Yes" --> TOP["Promote to top layer and duck media"]
  REG -- "No" --> AUTH["QM guest policy authorised"]
  AUTH -- "No" --> DENY["Fail-safe: discard QM surface and log event"]
  AUTH -- "Yes" --> LOWER["Compose below active safety layers"]
  TOP --> END["End"]
  LOWER --> END
  FS --> END
  DENY --> END
```

#### 5.3.3 Interaction sequence — eCall fault lamp pre-emption (Diagram 12 — `sequenceDiagram`)

Traces `UC-DISP-003`, `IF-DISP-004`, `FR-DISP-002`.

```mermaid
sequenceDiagram
  participant ECL as "ECU-IF-ECL"
  participant PRIO as "SWC-IF-DISP-PRIO"
  participant MFM as "ECU-IF-MFM"
  participant COMP as "SWC-IF-DISP-COMP"
  participant DEM as "ECU-SY-DEM"
  ECL->>PRIO: "ecall_fault_lamp with E2E"
  PRIO->>PRIO: "Verify CRC counter deadline"
  PRIO->>MFM: "Request media suppression for warning"
  PRIO->>COMP: "Promote eCall fault lamp to top priority"
  COMP-->>PRIO: "Presentation acknowledged"
  PRIO->>DEM: "Record priority arbitration trace"
```

#### 5.3.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR AP `SWC-IF-DISP-PRIO`, ASIL-B *(illustrative)*, `HPC-COCKPIT` | D5 §6 + *(assumption)* |
| Inputs | E2E `tell-tale_req`, `ar_overlay`, `mrm_state`, `ecall_fault_lamp`, `hmi_theme`, QM media surface list | D5 §5.10 + [R1][R2] |
| Outputs | `surface_prio`, `duck_req` to `ECU-IF-MFM`, Dem events | D5 §6 signal set |
| Scheduling | 10 ms arbitration task *(illustrative)*; event-triggered safety pre-emption | *(illustrative)* |
| Calibration | Static priority order: eCall/regulatory > ADAS MRM > cluster > nav > QM media > rear-seat *(assumption)* | [R2] + *(assumption)* |
| Failure modes / DTC | Stale priority frame `U0100` *(illustrative)*; arbitration fault `B1342` *(illustrative)*; panel path fault `B1291` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x22` `surface_prio` DID; `0x2E` priority-table write requires `0x29` Authentication (`0x27` distinct legacy service [R8]) | [R8] + *(assumption)* |

### 5.4 Shared diagnostic and DTC/UDS matrix

| Service / DTC | Pairing SWC | Gate / interlock | Source / marker |
|---|---|---|---|
| `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85`, `0x86` | `SWC-IF-DISP-LIVE` (server) with `COMP` / `PRIO` providers | `0x29` before `0x2E` / `0x31` / `0x14`; `0x31` aborts while safety surface active; `0x85` never masks ASIL-B DFCs | [R6][R8] |
| `B1291` Display panel, backlight, GMSL2 or direct fail-safe path fault | `LIVE` / `COMP` | Visual/acoustic fail-safe assertion | *(illustrative OEM assignment)* |
| `B1342` ECU internal / compositor or island fault | All three SWCs | Dem immediate latch and safe state | *(illustrative OEM assignment)* |
| `U0100` Lost communication with `ECU-IF-CDC` / `ECU-CH-ESC` | `PRIO` / `LIVE` | E2E deadline timeout; hold last valid tell-tale or safe pattern | *(illustrative OEM assignment)* |
| `U2101` Software / variant display-map incompatible | `COMP` | Coding mismatch or RXSWIN register divergence | *(illustrative OEM assignment)* |
| `U3000` Control module internal / guest surface policy violation | `COMP` / `PRIO` | Security-event log to `ECU-SY-SOC` | *(illustrative OEM assignment)* |

**ISO 15118 / RXSWIN OBD note:** [ISO 15118-20:2022 + Amd 1:2026](https://www.iso.org/standard/77845.html) governs EV charging communication and does **not** apply to display composition; RXSWIN is a separate UN R156 01-series obligation exposed via UDS `0x22` DID on the OBD/DoIP interface [R10].

---

## 6. Open calibration ledger

1. OEM HARA/TARA sign-off on ASIL-B composition guard versus safety-island allocation, measured FTTI and frame-liveness deadline *(illustrative today)* [R4][R9].
2. Hypervisor partition budget (CPU, GPU, RAM, IOMPU, TSN queues) and dependent-failure analysis per ISO 26262 Part 6 Annex D/E and Part 9 Clause 7 [R4][R5].
3. ISO 15008 legibility and luminance verification under sunlight/night plus ISO 15005 dialogue-priority compliance and ISO 16505 camera-monitor applicability if mirror replacement is enabled [R1][R2][R3].
4. Measured boot time, glass-to-command latency and compositor frame-liveness budget under worst-case GPU/CPU contention.
5. GMSL2 lane topology, link-cut fault isolation and direct fail-safe panel pattern definition across `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`.
6. NHTSA visual-manual glance acceptance criteria mapped to surface transition timing *(assumption)* [R7].
7. Diagnostic DID/RID numeric allocation, DTC OEM encoding and per-approval RXSWIN register / OBD DID read path [R8][R10].
8. Shed order and cranking dip thresholds with `ECU-EN-PWR` retaining cluster safety surfaces and direct fallback last.

---

## Reality Cross-Check

| Claim | Primary-source basis | Limitation / reality gap |
|---|---|---|
| ISO 15008:2017 and ISO 15005:2017 supply in-vehicle visual legibility (character size, contrast, luminance) and dialogue-management priority acceptance criteria; ISO 16505:2019 + Amd 1:2021 applies to camera-monitor systems | [R1][R2][R3] (accessed 2026-12-26) | Standards define acceptance methods rather than a fixed numerical frame-liveness deadline or ASIL; 100 ms / 200 ms budgets are *(illustrative / assumption)* |
| Type-1 hypervisor consolidation of QM IVI with an ASIL-B cluster/HUD safety partition and safety-island fallback reflects production practice | [R4][R5] (accessed 2026-12-26) | Exact partition layout, ASIL allocation and FFI evidence remain *(illustrative)* pending OEM HARA and silicon-specific qualification |
| GMSL2 serial links carry panel video with link-status/error reporting suitable for liveness supervision | [GMSL2 channel specification](https://www.analog.com/media/en/technical-documentation/user-guides/gmsl2-channel-specification-user-guide.pdf) (accessed 2026-12-26) | Exact lane count, cable length and direct-panel fallback electrical topology are OEM-specific |
| ISO 14229-1:2026 Edition 4 retains `0x29` Authentication alongside `0x27` SecurityAccess; UN R156 01 series (in force 2026-06-04) requires dedicated per-approval RXSWIN readable at least via OBD | [R8][R10] (accessed 2026-12-26) | DID/RID numbers and DTC codes are *(illustrative OEM assignments)* |
| ISO 21448:2022 SOTIF and NHTSA visual-manual distraction guidance inform stale-AR and glance acceptance | [R7][R9] (accessed 2026-12-26) | Neither fixes a compositor FTTI; glance thresholds require OEM HMI validation |
| `G3 + G4` placement and three-SWC refinement match the canonical catalogue and D5 domain derivation | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D5 domain](../domains/05-infotainment-connectivity-hmi.md) (2026-12-26) | Power, thermal, latency and QM/FFI budgets are *(illustrative / assumption)* pending OEM measurement |

---

## References

1. `[R1]` ISO, [ISO 15008:2017 — Road vehicles, ergonomic aspects of transport information and control systems, specifications and test procedures for in-vehicle visual presentation](https://www.iso.org/standard/62784.html?browse=tc) — accessed 2026-12-26.
2. `[R2]` ISO, [ISO 15005:2017 — Dialogue management principles and compliance procedures](https://www.iso.org/standard/69238.html?browse=tc) — accessed 2026-12-26.
3. `[R3]` ISO, [ISO 16505:2019 — Camera-monitor systems](https://www.iso.org/standard/72000.html), [ISO 16505:2019/Amd 1:2021](https://www.iso.org/standard/79475.html) — accessed 2026-12-26.
4. `[R4]` ISO, [ISO 26262-6:2018 — Software level (product development at the software level)](https://www.iso.org/standard/68388.html) — accessed 2026-12-26.
5. `[R5]` ISO, [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (Clause 5.4.9 / Table 1, Clause 7)](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
6. `[R6]` AUTOSAR, [AP R24-11 Communication Management](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf), [Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [Automotive API Gateway](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf) — accessed 2026-12-26.
7. `[R7]` NHTSA, [Visual-Manual Driver Distraction Guidelines for In-Vehicle Electronic Devices](https://federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices) — accessed 2026-12-26.
8. `[R8]` ISO, [ISO 14229-1:2026 — Unified diagnostic services, Part 1: Application layer (Edition 4)](https://www.iso.org/standard/87962.html) — accessed 2026-12-26.
9. `[R9]` ISO, [ISO 21448:2022 — SOTIF](https://www.iso.org/standard/77490.html), [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) and [Amd 1:2026](https://www.iso.org/standard/87920.html) (charging scope note only) — accessed 2026-12-26.
10. `[R10]` UNECE, [UN Regulation No. 156 01 series — WP.29-2025-142 (RXSWIN `7.1.1.3`, `7.1.4`, `7.2.1.2`, Annex 1 OBD readability)](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), [UN Regulation No. 155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) — accessed 2026-12-26.
