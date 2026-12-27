# SWC-IF-WIFI-RFMON

**Parent ECU:** `ECU-IF-WIFI`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-wifi.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-wifi.md).

### 5.3 `SWC-IF-WIFI-RFMON` — RF Band, Coexistence & Security Monitor

**Responsibility:** Monitor RF bands, TX power, antenna health, DFS/radar avoidance and thermal derate; arbitrate coexistence with cellular, GNSS, PC5 and eCall; emit gPTP-stamped IdsM events for rogue AP and jamming. AUTOSAR **Adaptive (AP)** QM partition with ASIL-B *(illustrative)* FFI reporting to `ECU-SY-SEC`. Traces `FR-WIFI-005`, `PERF-WIFI-003`, `ENV-WIFI-001`, `SEC-WIFI-003`.

#### 5.3.1 Block architecture (Diagram 10 — `flowchart`)

```mermaid
flowchart TD
  ANT["Antenna and RF front-end sensors"] --> BAND["Band power and DFS checker"]
  TEMP["wifi_temp sensor"] --> DERATE["Thermal and duty derate"]
  TEL["ECU-IF-TEL cellular activity"] --> COEX["Coexistence and priority arbiter"]
  ECL["ECU-IF-ECL emergency priority"] --> COEX
  BAND --> COEX
  DERATE --> COEX
  COEX --> TXCTL["TX power and channel control"]
  COEX --> RSSI["rf_rssi and link-quality publisher"]
  BAND --> IDS["Rogue AP and jam detector"]
  IDS --> EVT["gPTP-stamped IdsM security events"]
  EVT --> SOC["ECU-SY-SOC"]
  COEX --> DEM["Dem event reporter"]
```

#### 5.3.2 Decision flowchart — band compliance and fail-safe branch (Diagram 11 — `flowchart`)

Traces `ENV-WIFI-001`, `FR-WIFI-005`, `PERF-WIFI-002`; implements UN R10 07-series RF statement discipline [R1].

```mermaid
flowchart TD
  START["TX request on selected channel"] --> BAND["Channel and power inside RF statement"]
  BAND -- "No" --> FS["Fail-safe: block TX and report B1342"]
  BAND -- "Yes" --> DFS["Radar or DFS conflict"]
  DFS -- "Yes" --> SWITCH["Switch channel or reduce power"]
  DFS -- "No" --> PRIO["Emergency or cellular priority active"]
  PRIO -- "Yes" --> YIELD["Fail-safe: yield RF duty and disable hotspot"]
  PRIO -- "No" --> TEMP["Thermal within derate curve"]
  TEMP -- "No" --> DERATE["Reduce TX duty cycle"]
  TEMP -- "Yes" --> TX["Transmit and publish rf_rssi"]
  SWITCH --> TX
  DERATE --> TX
  YIELD --> END["End"]
  FS --> END
  TX --> END
```

#### 5.3.3 Interaction sequence — RF jam, containment and event reporting (Diagram 12 — `sequenceDiagram`)

Traces `UC-WIFI-005`, `PERF-WIFI-003`, `SEC-WIFI-003`.

```mermaid
sequenceDiagram
  participant RFMON as "SWC-IF-WIFI-RFMON"
  participant AP as "SWC-IF-WIFI-AP"
  participant FW as "ECU-NW-FW and ECU-SY-SEC"
  participant SOC as "ECU-SY-SOC"
  participant DEM as "ECU-SY-DEM"
  RFMON->>RFMON: "Sample RSSI noise floor and rogue beacons"
  RFMON->>AP: "Jamming and rogue AP detected"
  AP->>AP: "Quarantine VLAN and disable hotspot"
  RFMON->>FW: "Apply containment policy"
  FW-->>RFMON: "Policy acknowledged"
  RFMON->>SOC: "gPTP-stamped IdsM event within 500 ms"
  RFMON->>DEM: "Latch DFC and snapshot rf_rssi"
  Note over RFMON,SOC: "eCall and cellular emergency priority remain unaffected"
```

#### 5.3.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR AP `SWC-IF-WIFI-RFMON`, QM with FFI reporting *(assumption)*, `ZCU-FL` | D5 §6 + *(assumption)* |
| Inputs | RF front-end sensors, `wifi_temp`, `shed_level`, cellular/eCall priority flags, rogue-beacon scan | [R1] + *(assumption)* |
| Outputs | `rf_rssi`, TX channel/power commands, IdsM events, Dem events | D5 §6 signal set |
| Scheduling | 10 ms RF sample task *(illustrative)*; 500 ms event forwarding budget *(illustrative)* | *(illustrative)* |
| Calibration | UN R10 07-series para 3.1.8 bands/power/antennas [R1], DFS thresholds, RSSI hysteresis 3 dB *(illustrative)*, derate 85 degC *(illustrative)* | [R1] + *(illustrative)* |
| Failure modes / DTC | Antenna / RF front-end fault `U2101` *(illustrative)*; lost `power_mode` `U0100` *(illustrative)*; out-of-statement TX attempt `U3000` *(illustrative)*; internal fault `B1342` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x22` `rf_rssi` / `F195`, `0x19` DFC snapshot, `0x31` RF loopback requires `0x29` and aborts on `ecall_active` | [R5][R6] |

### 5.4 Shared diagnostic and DTC/UDS matrix

| Service / DTC | Pairing SWC | Gate / interlock | Source / marker |
|---|---|---|---|
| `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85`, `0x86` | `SWC-IF-WIFI-AP` (server) with `PROJ` / `RFMON` providers | `0x29` before `0x2E` / `0x31` / `0x14`; `0x27` fallback *(assumption)*; `0x85` never masks security events | [R5][R6] |
| `U0100` Lost communication with `ECU-EN-PWR` | `AP` / `RFMON` | E2E deadline timeout; hotspot fail-safe off | *(illustrative OEM assignment)* |
| `U2101` Control module software incompatible or RF fault | `AP` / `PROJ` / `RFMON` | Band SKU mismatch or antenna fault | *(illustrative OEM assignment)* |
| `B1342` ECU internal fault | All three SWCs | Dem immediate latch and safe state | *(illustrative OEM assignment)* |
| `U3000` Control module internal / policy violation | `PROJ` / `RFMON` | Security-event log to `ECU-SY-SOC` | *(illustrative OEM assignment)* |

**ISO 15118 / RXSWIN OBD note:** [ISO 15118-20:2022 + Amd 1:2026](https://www.iso.org/standard/77845.html) governs EV charging EVCC<->SECC communication and does **not** apply to Wi-Fi hotspot or projection; RXSWIN is a separate UN R156 01-series obligation exposed via UDS `0x22` DID on the OBD/DoIP interface [R3].

---

## 6. Open calibration ledger

1. OEM TARA sign-off on WPA3-only guest policy, `0x29` / `0x27` coexistence and VSS/VISS permission map [R2][R5][R6].
2. Regional RF SKU matrix: 2.4/5/6 GHz channels, max output power, antenna positions and installation provisions for the UN R10 07-series para 3.1.8 public statement [R1].
3. UN R10 07-series 20 MHz-6000 MHz immunity evidence and coexistence margin with cellular, GNSS, V2X PC5 and `ECU-IF-ECL` [R1].
4. Smartphone projection session timing, TLS 1.3 credential lifecycle and audio-focus arbitration with `ECU-IF-MFM`.
5. UWB anchor geometry, 12 h ranging key lifecycle and relay-attack resistance tests with `ECU-IF-DKEY` [R8].
6. FFI evidence for QM wireless saturation against ASIL-B HMI tell-tales and eCall availability (ISO 26262 Part 6 Annex D/E) *(illustrative today)*.
7. Diagnostic DID/RID numeric allocation, DTC OEM encoding and per-approval RXSWIN register / OBD DID read path [R3][R5].
8. Shed-order and cranking dip thresholds with `ECU-EN-PWR`, plus quiescent stay-alive budget for BLE/UWB wake.

---

## Reality Cross-Check

| Claim | Primary-source basis | Limitation / reality gap |
|---|---|---|
| UN R10 07 series (in force 2025-06-12) extends radiated immunity to 6000 MHz (30 V/m over 20-2000 MHz and 10 V/m over 2000-6000 MHz in over 90% of band for vehicles / ALSE-tested ESAs), adds AECS/ADS test conditions, and para 3.1.8 requires a public statement of RF bands, power levels, antenna positions and installation provisions | [R1] (accessed 2026-12-26) | Exact channel/power/antenna table is OEM and market specific; radiated-field 2-6 GHz severity applies to field methods, not stripline/BCI |
| UN R155 [2025/5] + ISO/SAE 21434:2021 require CSMS, continual monitoring, forensic data and TARA-driven mitigations for back-end and external wireless interfaces | [R2][R4] (accessed 2026-12-26) | Standards do not mandate WPA3-only, MACsec or VSS/VISS; those are architectural selections *(assumption)* |
| AUTOSAR AP R24-11 Firewall, IdsM, Communication Management and Automotive API Gateway provide allowlist, event aggregation, MACsec and VSS/VISS authorisation for QM cockpit guests | [R6] (accessed 2026-12-26) | Concrete allowlist policy and guest VLAN topology require OEM calibration |
| CCC Digital Key R3.0 defines UWB/BLE secure ranging with 12 h ranging keys and NFC fallback for relay resistance | [R8] (accessed 2026-12-26) | Distributed UWB anchor geometry and ranging-accuracy thresholds remain open (D5 CAL-D5-11) |
| ISO 14229-1:2026 Edition 4 retains `0x29` Authentication alongside `0x27` SecurityAccess; UN R156 01 series (in force 2026-06-04) requires dedicated per-approval RXSWIN readable at least via OBD | [R3][R5] (accessed 2026-12-26) | DID/RID numbers and DTC encoding are *(illustrative OEM assignments)* |
| `G2` placement and three-SWC refinement match the canonical catalogue and D5 domain derivation | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D5 domain](../domains/05-infotainment-connectivity-hmi.md) (2026-12-26) | All power, thermal, latency and QM/FFI budgets are *(illustrative / assumption)* pending OEM measurement |

---

## References

1. `[R1]` UNECE, [UN Regulation No. 10, 07 series of amendments (in force 2025-06-12)](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf), [WP.29/2024/90 authentic amendment text](https://unece.org/sites/default/files/2025-01/ECE-TRANS-WP.29-2024-90e_1.pdf), [R10 06/Amend.1 para 3.1.8 RF statement](https://unece.org/sites/default/files/2021-05/R010r6am1e.pdf) — accessed 2026-12-26.
2. `[R2]` European Union, [UN Regulation No. 155 [2025/5] — CSMS](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) — accessed 2026-12-26.
3. `[R3]` UNECE, [UN Regulation No. 156 01 series — WP.29-2025-142 (RXSWIN `7.1.1.3`, `7.1.4`, `7.2.1.2`, Annex 1 OBD readability)](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) — accessed 2026-12-26.
4. `[R4]` ISO, [ISO/SAE 21434:2021 — Cybersecurity engineering](https://www.iso.org/standard/70918.html) — accessed 2026-12-26.
5. `[R5]` ISO, [ISO 14229-1:2026 — Unified diagnostic services, Part 1: Application layer (Edition 4)](https://www.iso.org/standard/87962.html) — accessed 2026-12-26.
6. `[R6]` AUTOSAR, [AP R24-11 Communication Management](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf), [Specification of Firewall](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Firewall.pdf), [Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [Automotive API Gateway](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf) — accessed 2026-12-26.
7. `[R7]` IEEE, [IEEE 802.11ax (Amendment to IEEE 802.11 wireless LAN MAC/PHY)](https://standards.ieee.org/ieee/802.11ax/7212/), [Wi-Fi Alliance WPA3 security](https://www.wi-fi.org/discover-wi-fi/wi-fi-certified-wpa3) — accessed 2026-12-26.
8. `[R8]` Car Connectivity Consortium, [Digital Key Release 3.0](https://carconnectivity.org/car-connectivity-consortium-delivers-digital-key-release-3-0-specification-businesswire), [Digital Key whitepaper](https://carconnectivity.org/wp-content/uploads/2022/12/CCC_Digital_Key_Whitepaper_Approved_v2-1.pdf), [UWB spectrum regulatory position](https://carconnectivity.org/wp-content/uploads/2022/12/UWB-Spectrum-Regulatory-Position.pdf) — accessed 2026-12-26.
9. `[R9]` ISO, [ISO 21448:2022 — SOTIF](https://www.iso.org/standard/77490.html), [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) and [Amd 1:2026](https://www.iso.org/standard/87920.html) (charging scope note only) — accessed 2026-12-26.
