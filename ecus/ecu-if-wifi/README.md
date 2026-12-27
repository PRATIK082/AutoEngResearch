# ECU-IF-WIFI ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-wifi.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-wifi.md).

# ECU-IF-WIFI — Wi-Fi / Bluetooth / UWB Combo Radio Deep V-Model Dossier

**Status:** Active derivation (2026-12-26)  
**Branch:** `research/complete-ecu-vcycle-and-architecture`  
**Canonical ID:** `ECU-IF-WIFI` — Wi-Fi / BT / UWB Connectivity Module — [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (`DERIVED`, `ZCU-FL`, `Combo wireless SoC`, `SOME/IP, TLS`, `QM`, `ZCU`)  
**Level coverage:** `DOM`, `SYS.1`, `SYS.2`, `HWE`, `SWE.1`, `SWE.2`, `SWE.3`, `SWE.4` with paired `ATP` / `STP` / `ITP` / `UTP`  
**Baseline:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [D5 domain specification](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [G1-G5 gate definitions](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md)  
**Toolchain contract (plain-code references; local-only paths deliberately not linked):** GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard.  
**Input provenance:** `DERIVED` (canonical catalogue) + D5 `USER-31..39` context + web-verified primary standards `accessed 2026-12-26` (see `## References`).

---

## 1. ECU working concept, placement gates, host and envelope

### 1.1 Working concept

`ECU-IF-WIFI` is the short-range wireless connectivity function at `ZCU-FL`, providing a **guest-isolated cabin hotspot, smartphone projection link and short-range UWB/BLE ranging front-end**:

1. `SWC-IF-WIFI-AP` operates the WPA3-protected 2.4/5/6 GHz access point in a dedicated guest VLAN with no route to safety CAN FD or the backbone service bus; NAT, client isolation and firewall policy are enforced jointly with `ECU-NW-FW` and `ECU-SY-SEC` [R2][R6].
2. `SWC-IF-WIFI-PROJ` manages smartphone projection and cabin device pairing over Wi-Fi direct / BLE, publishing only allowlisted `ara::com` / Automotive API Gateway VSS/VISS signals to `ECU-IF-ICU`; no guest payload reaches `ECU-IF-DISP` or `ECU-IF-MFM` without policy authorisation [R6].
3. `SWC-IF-WIFI-RFMON` supervises RF bands, transmit power, antenna state, DFS/radar avoidance, coexistence with cellular, GNSS, V2X PC5 and `ECU-IF-ECL`, and generates gPTP-stamped IdsM security events for rogue AP, VLAN escape attempt and RF jamming [R1][R2][R4].

Three invariants govern all design decisions:

- **No safety-bus reachability:** hotspot and projection clients are strictly QM and segregated by VLAN/MACsec plus an allowlist firewall; a compromised guest never obtains a route to braking, steering, eCall or cluster safety surfaces [R2][R6].
- **Regulatory RF envelope:** transmit frequency bands, maximum output power and antenna positions follow the UN R10 07-series paragraph 3.1.8 public RF statement, with immunity verified from 20 MHz to 6000 MHz (30 V/m over 20-2000 MHz and 10 V/m over 2000-6000 MHz radiated-field severity in over 90% of each band) [R1].
- **Load-shed and emergency precedence:** Wi-Fi is shed before cluster safety surfaces and `ECU-IF-ECL` during low-voltage crank dips, and its RF duty yields to emergency cellular / eCall transmission [R1][R6].

### 1.2 Placement gate evaluation (G1-G5)

| Gate | Question | Decision for `ECU-IF-WIFI` | Rationale |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms / fail-safe actuator loop? | **Not triggered** *(assumption)* | Pure QM convenience connectivity with no actuator path; safety surfaces are protected by isolation, not by ASIL control |
| `G2` | Regional I/O, local bus, high channel count, local power switching? | **Active — primary** | Combo radio front-end, antennas, RF switches, regional band SKUs and `ZCU-FL` local power switching are zone I/O [R1] |
| `G3` | Cross-zone fusion, cloud/PKI, OTA campaign, central orchestration? | **Not active** | Firewall/IdsM policy and VSS/VISS authorisation are hosted on `ECU-SY-SEC` / `HPC-CENTRAL`, not in the radio front-end [R6] |
| `G4` | Safety redundancy or variant portability with independent power/clock? | **Not triggered** *(assumption)* | No safety redundancy allocation; UWB ranging keys relay-critical security but not a fail-safe actuator loop [R8] |
| `G5` | Certified legacy black-box algorithm retained? | **Not triggered** *(assumption)* | No certified legacy wireless black box is carried over |

**Active gate set:** `G2` — consistent with D5 domain §6 (18/18 D5 IDs) and the canonical catalogue entry.

### 1.3 Host, SoC class, stack and power/thermal envelope

| Attribute | Allocation | Source / marker |
|---|---|---|
| Physical host | `ZCU-FL` combo wireless partition | Catalogue + D5 §6 (2026-12-26) |
| SoC class *(illustrative selection)* | Wi-Fi 6/6E + Bluetooth LE + UWB combo wireless SoC with secure element, RF front-end and multi-antenna interface | D5 §6 `Combo wireless SoC`; part selection *(assumption)* |
| Software stack | AUTOSAR Adaptive `ara::com` (SOME/IP + SOME/IP-SD), `ara::diag`, Firewall / IdsM client, TLS 1.3, Automotive API Gateway VSS/VISS client *(assumption)* | [R2][R6] + *(assumption)* |
| External protocols | IEEE 802.11ax (2.4/5/6 GHz), WPA3, Wi-Fi Direct, Bluetooth LE, UWB impulse radio (CCC Digital Key R3.0 ranging), TLS 1.3, SOME/IP, UDS over DoIP | [R1][R7][R8] + D5 `IF-IF-001` |
| RF statement / EMC | UN R10 07-series para 3.1.8 bands, power levels, antenna positions and installation provisions; immunity 20 MHz-6000 MHz; ISO 16750 / LV 124 transients | [R1] |
| Nominal supply / peak current | 12 V nominal LV bus *(illustrative)*; peak 5 GHz/6 GHz TX burst 1.2 A at 12 V *(illustrative)*; average active 3 W *(illustrative)* | *(illustrative)* |
| Quiescent / sleep | Stay-alive BLE/UWB wake < 0.1 W *(assumption)*; hotspot disabled in sleep | D5 `ENV-IF-004` + *(assumption)* |
| Thermal envelope | SoC junction limit 105 degC *(illustrative)*; duty-cycle derate above 85 degC *(illustrative)* | *(illustrative)* |

### 1.4 Variant applicability

| Variant | Hotspot | Smartphone projection | UWB / BLE ranging | Notes |
|---|---|---|---|---|
| `VAR-CEV-001` (compact EV) | 2.4/5 GHz WPA3 guest VLAN *(assumption)* | Enabled *(assumption)* | Optional single-anchor BLE *(assumption)* | Regional band SKU per [R1] |
| `VAR-PSUV-001` (premium SUV) | Dual-band + 6 GHz where permitted *(assumption)* | Enabled with multi-device profile *(assumption)* | UWB anchor cluster with `ECU-IF-DKEY` [R8] | Full cabin convenience content per D5 `VAR-IF-002` |
| `VAR-CVAN-001` (commercial van) | Service-only / restricted guest VLAN *(assumption)* | Disabled or fleet profile *(assumption)* | Fleet BLE wake *(assumption)* | Hotspot may be inhibited for fleet security policy |

### 1.5 Overall ECU block architecture (Diagram 1 — `flowchart`)

Traces `SYS2-WIFI-001`, `HWE-WIFI-001`, `SEC-WIFI-001`..`003`.

```mermaid
flowchart LR
  subgraph ZCU["ZCU-FL combo radio"]
    ANT["Combo antennas 2.4 5 6 GHz BLE UWB"]
    RF["RF front-end and band switch"]
    AP["SWC-IF-WIFI-AP"]
    PROJ["SWC-IF-WIFI-PROJ"]
    RFMON["SWC-IF-WIFI-RFMON"]
    SE["Secure element and ranging key store"]
  end
  subgraph SEC["Security and backbone"]
    FW["ECU-NW-FW and ECU-SY-SEC firewall"]
    IDS["ECU-SY-SEC IdsM and ECU-SY-SOC"]
    GW["ECU-NW-CGW and Automotive API Gateway"]
    UCM["ECU-SY-OTA and UCM"]
  end
  subgraph PEERS["Vehicle peers and guests"]
    ICU["ECU-IF-ICU and ECU-IF-NAV"]
    DKEY["ECU-IF-DKEY UWB anchors"]
    PWR["ECU-EN-PWR power_mode"]
    TEL["ECU-IF-TEL cellular coexistence"]
    ECL["ECU-IF-ECL emergency priority"]
    CLT["Guest phone and projection client"]
  end
  ANT --> RF
  RF --> AP
  RF --> PROJ
  RF --> RFMON
  SE --> PROJ
  AP -- "Guest VLAN with WPA3" --> CLT
  AP --> FW
  PROJ --> FW
  FW --> GW
  GW --> ICU
  RFMON --> IDS
  RFMON --> TEL
  RFMON --> ECL
  PROJ <--> DKEY
  PWR -- "CAN FD E2E shed_level" --> RFMON
  UCM <--> AP
```

---

## 2. Use-case catalogue (`UC-WIFI-*`)

| Use case ID | Actor / trigger | Primary canonical ID | Supporting IDs | Observable outcome | Trace to requirements |
|---|---|---|---|---|---|
| `UC-WIFI-001` | KL30 wake and regional band SKU self-test | `ECU-IF-WIFI` | `ECU-EN-PWR`, `ECU-SY-DEM` | Verified boot, antenna/RF front-end check, guest AP disabled until firewall allowlist loaded | `FR-WIFI-001`, `SEC-WIFI-001` |
| `UC-WIFI-002` | Occupant connects phone to WPA3 cabin hotspot | `ECU-IF-WIFI` | `ECU-NW-FW`, `ECU-SY-SEC` | Guest VLAN with client isolation and NAT only; no route to safety CAN FD or service bus | `FR-WIFI-002`, `SEC-WIFI-001`, `IF-WIFI-001` |
| `UC-WIFI-003` | Smartphone projection session start or termination | `ECU-IF-WIFI` | `ECU-IF-ICU`, `ECU-IF-MFM` | Authenticated projection link, allowlisted VSS/VISS signals only, audio focus token requested via `ECU-IF-MFM` | `FR-WIFI-003`, `SEC-WIFI-002`, `IF-WIFI-002` |
| `UC-WIFI-004` | UWB / BLE ranging for digital key wake | `ECU-IF-WIFI` | `ECU-IF-DKEY` | Signed ranging frames with 12 h ranging keys and relay-attack resistance *(assumption)*; no direct actuation authority | `FR-WIFI-004`, `SEC-WIFI-003` |
| `UC-WIFI-005` | Rogue AP, VLAN escape or RF jam detected | `ECU-IF-WIFI` | `ECU-SY-SEC`, `ECU-SY-SOC` | Guest VLAN quarantined, AP disabled or relocated channel, gPTP-stamped IdsM security event forwarded | `FR-WIFI-005`, `SEC-WIFI-003`, `DIAG-WIFI-003` |
| `UC-WIFI-006` | Low-voltage crank dip or emergency call active | `ECU-IF-WIFI` | `ECU-EN-PWR`, `ECU-IF-ECL`, `ECU-IF-TEL` | Hotspot shed first and RF duty yielded to eCall / cellular priority; UWB stay-alive retained where specified | `FR-WIFI-006`, `ENV-WIFI-003`, `PERF-WIFI-002` |

---

## 3. Mandatory requirement catalogue (all 8 types, 29 rows)

All engineering numbers not quoted from a cited primary standard are marked *(illustrative)* or *(assumption)*. Reference tags `[R1]`–`[R9]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

### 3.1 Functional requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `FR-WIFI-001` | On KL30 wake, `ECU-IF-WIFI` shall run measured boot, verify regional band SKU and RF front-end self-test, and enable guest services only after firewall policy load | `UC-WIFI-001`; [R1][R6] | STP cold-start policy-order test | `ECU-IF-WIFI` |
| `FR-WIFI-002` | The AP shall provide WPA3 guest access with client isolation, NAT and a dedicated VLAN with no route to safety CAN FD or backbone service segments | `UC-WIFI-002`; [R2][R6] | STP VLAN escape / scan sweep | `ECU-IF-WIFI`, `ECU-NW-FW` |
| `FR-WIFI-003` | The unit shall establish authenticated smartphone projection and publish only allowlisted VSS/VISS or `ara::com` signals to `ECU-IF-ICU` | `UC-WIFI-003`; [R6] | ITP Automotive API Gateway allowlist check | `ECU-IF-WIFI`, `ECU-IF-ICU` |
| `FR-WIFI-004` | The UWB/BLE front-end shall provide signed ranging frames and 12 h ranging keys for `ECU-IF-DKEY` without direct drive-permission actuation | `UC-WIFI-004`; [R8] | STP relay-attack and replay test | `ECU-IF-WIFI`, `ECU-IF-DKEY` |
| `FR-WIFI-005` | The unit shall detect rogue AP, VLAN escape attempt and sustained RF jamming, quarantine the guest VLAN and emit gPTP-stamped IdsM events | `UC-WIFI-005`; [R2][R4] | STP rogue-AP and jammer injection | `ECU-IF-WIFI`, `ECU-SY-SEC` |
| `FR-WIFI-006` | On shed request or active eCall, the unit shall disable hotspot and yield RF duty to cellular / eCall while retaining BLE/UWB wake where configured | `UC-WIFI-006`; D5 `SAF-IF-005`; *(assumption)* | STP shed-order and RF coexistence bench | `ECU-IF-WIFI`, `ECU-EN-PWR` |

### 3.2 Performance / timing requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `PERF-WIFI-001` | Guest AP beacon and firewall policy ready within 5 s *(illustrative)* of KL30 stable power; projection session handover within 300 ms *(illustrative)* | `UC-WIFI-001`, `UC-WIFI-003`; *(illustrative)* | STP boot and handover timing bench | `ECU-IF-WIFI` |
| `PERF-WIFI-002` | Hotspot shutdown after shed request or emergency-priority assertion shall complete within 100 ms *(illustrative)* | `UC-WIFI-006`; *(illustrative)* | STP priority-pre-emption timing | `ECU-IF-WIFI`, `ECU-IF-ECL` |
| `PERF-WIFI-003` | Security-event write to `ECU-SY-SOC` shall complete within 500 ms *(illustrative)* with gPTP timestamp and atomic commit | UN R155 continual monitoring [R2] | STP jammer-to-SOC latency test | `ECU-IF-WIFI`, `ECU-SY-SOC` |

### 3.3 Safety requirements (ISO 26262 / freedom from interference)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `SAF-WIFI-001` | QM hotspot and projection traffic shall not degrade ASIL-B tell-tale, AR overlay or `ECU-IF-ECL` availability; freedom from interference shall be shown by budgeted CPU, RAM, Ethernet queues and RF duty | ISO 26262:2018 Part 6 FFI *(illustrative allocation)*; D5 `SAF-IF-004` | STP saturation test with active cluster tell-tale and eCall | `ECU-IF-WIFI`, `ECU-IF-IC`, `ECU-IF-ECL` |
| `SAF-WIFI-002` | `shed_level` and `power_mode` shall be CRC / counter / deadline protected; invalid frames shall fail safe to hotspot disabled *(assumption)* | D5 `IF-IF-001`; *(illustrative)* | STP E2E corruption injection | `ECU-IF-WIFI`, `ECU-EN-PWR` |
| `SAF-WIFI-003` | ISO 21448:2022 SOTIF consideration: UWB/BLE ranging false-positive shall never directly authorise vehicle motion without `ECU-IF-DKEY` certificate and token gating *(assumption)* | [R9] ISO 21448:2022; [R8] | STP false-ranging and relay matrix | `ECU-IF-WIFI`, `ECU-IF-DKEY` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `SEC-WIFI-001` | Guest VLAN shall be enforced by MACsec / firewall allowlist with `ECU-NW-FW` and `ECU-SY-SEC`; WPA3 SAE and client isolation shall be mandatory; legacy WPA2-Personal shall be rejected *(assumption)* | UN R155 [R2]; ISO/SAE 21434 [R4]; [R7] | STP rogue client and VLAN escape test | `ECU-IF-WIFI`, `ECU-SY-SEC` |
| `SEC-WIFI-002` | Projection sessions shall authenticate via TLS 1.3 and the Automotive API Gateway VSS/VISS authorisation policy; guest write requests to vehicle signals shall be denied by default | [R6]; [R2] | ITP unauthorised VSS write rejection | `ECU-IF-WIFI`, `ECU-NW-CGW` |
| `SEC-WIFI-003` | Rogue AP, de-authentication flood, VLAN escape and UWB relay attempts shall generate gPTP-stamped security events for CSMS continual monitoring | UN R155 [R2]; [R4][R8] | STP attack suite + SOC correlation | `ECU-IF-WIFI`, `ECU-SY-SOC` |
| `SEC-WIFI-004` | Combo-radio firmware updates shall be UCM-authenticated A/B with rollback and RXSWIN readable via OBD UDS DID per UN R156 01-series `7.1.1.3`, `7.1.4`, `7.2.1.2` and Annex 1 | [R3][R5]; [R6] | STP interrupted update + OBD RXSWIN read | `ECU-IF-WIFI`, `ECU-SY-OTA` |

### 3.5 Diagnostics requirements (UDS / DoIP / SOVD / DTC)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `DIAG-WIFI-001` | The unit shall expose UDS ISO 14229-1:2026 services `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85` over DoIP / OBD and SOVD on the AP service tier | [R5][R6]; D5 `DIAG-IF-001` | ITP service matrix | `ECU-IF-WIFI`, `ECU-NW-DIAG` |
| `DIAG-WIFI-002` | DTC memory shall store occurrence/ageing counters and gPTP-stamped snapshots of `hotspot_state`, `rf_rssi`, `shed_level` and `vlan_state` *(illustrative snapshot set)* | D5 `DIAG-IF-003`; *(illustrative)* | STP DTC injection and readback | `ECU-IF-WIFI`, `ECU-SY-DEM` |
| `DIAG-WIFI-003` | Representative DTCs shall include `U0100`, `U2101`, `B1342`, `U3000` *(illustrative OEM assignments)*; DID `F190` VIN, `F195` software version and per-approval RXSWIN DID shall be readable via OBD / DoIP | D5 `DIAG-IF-003`; UN R156 01-series [R3] | STP DTC and RXSWIN DID readout | `ECU-IF-WIFI`, `ECU-SY-DEM` |
| `DIAG-WIFI-004` | Routine Control `0x31` (RF loopback, WPA3 handshake self-test) shall require `0x29` Authentication (distinct from `0x27` SecurityAccess) and abort while emergency priority is active; `0x85` shall never mask security events | [R5][R2] + *(assumption)* | ITP negative-response and masking test | `ECU-IF-WIFI` |

### 3.6 Configuration / variant requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `VAR-WIFI-001` | Variant coding shall select regional 2.4/5/6 GHz channel plan, maximum TX power and antenna configuration matching the UN R10 para 3.1.8 RF statement | [R1]; D5 `VAR-IF-001`-`003` | ATP RF statement vs coding audit | `ECU-IF-WIFI` |
| `VAR-WIFI-002` | Hotspot / projection / UWB feature enablement shall be written only under authenticated `0x2E` into dual-bank storage and bound to the per-approval RXSWIN register | [R3][R5] | STP unauthorised coding-write rejection | `ECU-IF-WIFI`, `ECU-SY-OTA` |

### 3.7 Interface requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `IF-WIFI-001` | Guest network traffic shall be carried in a dedicated VLAN with WPA3, client isolation and NAT only; firewall rules shall be supplied by `ECU-SY-SEC` and enforced at `ECU-NW-FW` | [R6]; D5 `SEC-IF-002` | ITP packet-path verification across VLAN | `ECU-IF-WIFI`, `ECU-NW-FW` |
| `IF-WIFI-002` | Vehicle-visible services shall use SOME/IP + SOME/IP-SD over `ara::com` (`hotspot_state`, `phone_proj`, `rf_rssi`) and Automotive API Gateway VSS/VISS for guest queries | D5 §6 signal set; [R6] | ITP service discovery and VSS allowlist test | `ECU-IF-WIFI`, `ECU-IF-ICU` |
| `IF-WIFI-003` | UWB/BLE ranging exchange shall provide signed frames, 12 h ranging key handle and `uwb_range` to `ECU-IF-DKEY` over the secured local link | [R8]; D5 §5.10 | ITP ranging-key lifecycle and replay test | `ECU-IF-WIFI`, `ECU-IF-DKEY` |
| `IF-WIFI-004` | Physical units shall be `dBm` for `rf_rssi`, `m` for `uwb_range`, `degC` for `wifi_temp`, and network byte order for SOME/IP fields | *(assumption)* | ITP decode golden vectors | `ECU-IF-WIFI` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `ENV-WIFI-001` | Radio assembly shall meet UN R10 07-series EMC type approval with immunity tested from 20 MHz to 6000 MHz (30 V/m over 20-2000 MHz and 10 V/m over 2000-6000 MHz in over 90% of each band) and publish the para 3.1.8 RF statement | [R1] | STP EMC chamber, RF statement audit | `ECU-IF-WIFI` |
| `ENV-WIFI-002` | Radio shall survive ISO 16750 / LV 124 load-dump and transient immunity without creating a route to the safety bus | D5 `ENV-IF-001`; [R1] | STP transient bench + VLAN recheck | `ECU-IF-WIFI` |
| `ENV-WIFI-003` | SoC junction limit 105 degC *(illustrative)*, TX duty derate above 85 degC *(illustrative)*, and hotspot shed before eCall and cluster safety surfaces during crank dips below 9 V *(illustrative)* | *(illustrative)*; D5 `SAF-IF-005` | STP thermal and shed-order bench | `ECU-IF-WIFI`, `ECU-EN-PWR` |
| `ENV-WIFI-004` | Stay-alive BLE/UWB wake quiescent below 0.1 W *(assumption)*; hotspot off in sleep | D5 `ENV-IF-004`; *(assumption)* | STP quiescent-current measurement | `ECU-IF-WIFI` |

---

## 4. V-Model chain and paired ATP / STP / ITP / UTP

### 4.1 Derivation chain (`DOM` -> `SWE.4`)

| Level | Level-chain ID | Work product / design statement | Trace to canonical IDs | Verification gate | Paired test artifact |
|---|---|---|---|---|---|
| `DOM` | `CH-WIFI-IF-001` | Domain intent: guest-isolated short-range connectivity, regional RF statement [R1], CSMS/TARA coverage [R2], no safety-bus reachability | `ECU-IF-WIFI`, `ECU-IF-ICU`, `ECU-IF-DKEY` | `**Status**: Approved` DOM review | `ATP-WIFI-001` |
| `SYS.1` | `SYS1-WIFI-001` | Vehicle-level security goal `SG-D5-CON-001` *(illustrative SEC-P1)*, QM freedom-from-interference constraint on ASIL-B HMI, UN R155 CSMS [R2] | `ECU-IF-WIFI`, `ECU-SY-SEC`, `ECU-IF-IC` | `**Status**: Approved` SYS.1 review + TARA | `ATP-WIFI-002` |
| `SYS.2` | `SYS2-WIFI-001` | TSR allocation, `G2` placement on `ZCU-FL`, guest VLAN boundary, shed order, RF coexistence with `ECU-IF-TEL` / `ECU-IF-ECL` | `ECU-IF-WIFI`, `ECU-NW-FW`, `ECU-SY-SEC` | `**Status**: Approved` SYS.2 review + TARA | `STP-WIFI-001` |
| `HWE` | `HWE-WIFI-001` | Combo wireless SoC, RF front-end, band switch, antennas, secure element, UN R10 para 3.1.8 RF statement [R1] | `ECU-IF-WIFI` | `**Status**: Approved` HWE review | `STP-WIFI-002` |
| `SWE.1` | `SWE1-WIFI-001` | SSR: VLAN / WPA3 enforcement hooks, TLS 1.3 projection auth, VSS/VISS allowlist, IdsM event format, E2E shed check, UCM/RXSWIN verification | `ECU-IF-WIFI`, `ECU-SY-DEM` | `**Status**: Approved` SWE.1 review | `STP-WIFI-003` |
| `SWE.2` | `SWE2-WIFI-001` | Three SWC partitions (`SWC-IF-WIFI-AP`, `SWC-IF-WIFI-PROJ`, `SWC-IF-WIFI-RFMON`), `ara::com` ports, firewall/IdsM clients, scheduling | `ECU-IF-WIFI` (SWCs in §5) | `**Status**: Approved` SWE.2 review | `ITP-WIFI-001` |
| `SWE.3` | `SWE3-WIFI-001` | Module design: AP guest-isolation state machine, projection session key lifecycle, RF band/coexistence arbiter, UDS authentication gate | `ECU-IF-WIFI` | `**Status**: Approved` SWE.3 review | `UTP-WIFI-001` |
| `SWE.4` | `SWE4-WIFI-001` | Code-level constructs: static VLAN rule tables, bounded parsing of guest frames, explicit return codes, MISRA C:2025 / CERT C | `ECU-IF-WIFI` | `**Status**: Approved` SWE.4 review + static analysis | `UTP-WIFI-002` |

**`Implements` directives:** `SWE1-WIFI-001` **Implements** `SYS2-WIFI-001`, `SAF-WIFI-001`..`003`, `SEC-WIFI-001`..`004`; `SWE2-WIFI-001` **Implements** `SWE1-WIFI-001`; `SWE3-WIFI-001` **Implements** `SWE2-WIFI-001`; `SWE4-WIFI-001` **Implements** `SWE3-WIFI-001`. `**Status**: Approved` on every level gate above.

### 4.2 Paired ATP / STP / ITP / UTP specification

| Artifact ID | Paired development level | Objective and test basis | Representative cases | Status gate |
|---|---|---|---|---|
| `ATP-WIFI-001` | `DOM` | Validate charter, UN R10 RF statement scope and variant content against `UC-WIFI-001`-`006` | CEV/PSUV/CVAN feature matrix; RF band vs approval audit | `**Status**: Approved` |
| `ATP-WIFI-002` | `SYS.1` | Validate `SG-D5-CON-001`, TARA guest-threat coverage and FFI constraint [R2][R4] | VLAN escape, rogue AP and UWB relay threat models | `**Status**: Approved` |
| `STP-WIFI-001` | `SYS.2` | Validate `G2` allocation, firewall boundary, shed order and RF coexistence | E2E shed injection; RF contention with eCall and PC5 | `**Status**: Approved` |
| `STP-WIFI-002` | `HWE` | Validate UN R10 07-series RF bands/power/antenna statement and 20 MHz-6000 MHz immunity [R1] | EMC chamber; antenna disconnect; thermal derate; transient pulses | `**Status**: Approved` |
| `STP-WIFI-003` | `SWE.1` | Validate SSR: WPA3-only policy, VSS/VISS allowlist, IdsM event gPTP stamps, UCM rollback | WPA2 downgrade; unauthorised VSS write; interrupted A/B update | `**Status**: Approved` |
| `ITP-WIFI-001` | `SWE.2` | Validate SWC integration over `ara::com`, firewall rules, DoIP/SOVD and ranging-key API | SOME/IP-SD rogue offer; VLAN path sweep; `0x29` gate check | `**Status**: Approved` |
| `UTP-WIFI-001` | `SWE.3` | Validate AP isolation state machine, projection session lifecycle and RF arbiter | Counter wrap; session key expiry; DFS channel switch; `0x85` masking | `**Status**: Approved` |
| `UTP-WIFI-002` | `SWE.4` | Validate defensive C behaviour under malformed guest frames and static bounds | Oversized frame; VLAN tag spoof; MISRA/CERT clean report | `**Status**: Approved` |

### 4.3 Traceability discipline and domain-SWC reconciliation

Spec Kit supplies `spec.md`, `plan.md` and `tasks.md` scaffolding; `spec-kit-v-model` v0.7.2 supplies the `REQ` -> `ATP` -> `SYS` -> `STP` -> `HAZ` -> `ARCH` -> `ITP` -> `MOD` -> `UTP` chain with bidirectional traceability and `**Status**: Approved` gates. Local-only toolchain directories are referenced as plain code only. D5 domain §6 names three SWCs for `ECU-IF-WIFI`; this dossier preserves those exact IDs and refines their contracts:

| D5 SWC | Dossier responsibility | Refinement |
|---|---|---|
| `SWC-IF-WIFI-AP` | WPA3 guest AP, VLAN isolation, DHCP/NAT and shed handling | Owns guest containment and firewall rule application |
| `SWC-IF-WIFI-PROJ` | Smartphone projection, TLS 1.3 auth and VSS/VISS allowlist | Owns pairing/session keys and `phone_proj` publication |
| `SWC-IF-WIFI-RFMON` | RF band/power/antenna monitor, coexistence and IdsM reporting | Owns UN R10 RF statement compliance and security events |

### 4.4 Overall ECU operational state machine (Diagram 2 — `stateDiagram-v2`)

Traces `SYS2-WIFI-001`, `SWE1-WIFI-001` and `FR-WIFI-001`..`006`.

```mermaid
stateDiagram-v2
  state "Boot_Verified" as W0
  state "Policy_Loading" as W1
  state "Hotspot_Active" as W2
  state "Projection_Active" as W3
  state "Ranging_Only" as W4
  state "Quarantined" as W5
  state "OTA_Staging" as W6
  state "Shed_Off" as W7
  [*] --> W0: "KL30 stable"
  W0 --> W1: "Measured boot OK"
  W0 --> W5: "Boot failure"
  W1 --> W2: "Firewall and VLAN policy active"
  W1 --> W5: "Policy load failed"
  W2 --> W3: "Authenticated projection start"
  W3 --> W2: "Projection ended"
  W2 --> W4: "Hotspot disabled by config"
  W3 --> W4: "Projection ended and ranging retained"
  W2 --> W5: "Rogue AP or VLAN escape"
  W3 --> W5: "Auth or VSS policy violation"
  W4 --> W5: "UWB relay detected"
  W5 --> W4: "Containment and security reset"
  W2 --> W7: "Shed level high or eCall active"
  W3 --> W7: "Shed level high or eCall active"
  W4 --> W7: "Shed level high"
  W7 --> W4: "Power restored and ranging enabled"
  W7 --> W2: "Power restored and hotspot enabled"
  W4 --> W6: "Signed package in PARK"
  W6 --> W4: "Validation or rollback OK"
  W6 --> W5: "Signature invalid"
```

---

## 5. Per-SWC design

### 5.1 `SWC-IF-WIFI-AP` — Guest AP & VLAN Containment

**Responsibility:** Operate the WPA3 cabin access point, enforce guest VLAN, client isolation and NAT, apply firewall rules from `ECU-SY-SEC`, and shut down on shed or emergency priority. AUTOSAR **Adaptive (AP)** QM partition on `ZCU-FL`. Traces `FR-WIFI-001`, `FR-WIFI-002`, `FR-WIFI-006`, `SEC-WIFI-001`.

#### 5.1.1 Block architecture (Diagram 3 — `flowchart`)

```mermaid
flowchart TD
  CFG["Regional channel and power coding"] --> AP["WPA3 SAE AP controller"]
  RAD["RF front-end and band switch"] --> AP
  FW["ECU-SY-SEC firewall rule set"] --> VLAN["Guest VLAN and client isolation"]
  AP --> VLAN
  VLAN --> NAT["NAT and DHCP guest scope"]
  NAT --> CLT["Guest phones"]
  VLAN --> AUDIT["Flow audit and IdsM reporter"]
  PWR["CAN FD E2E shed_level"] --> PRIO["Shed and emergency priority gate"]
  ECL["ecall_active priority"] --> PRIO
  PRIO --> AP
  PRIO --> VLAN
  PRIO --> DEM["Dem event reporter"]
```

#### 5.1.2 Decision flowchart — guest admission and fail-safe branch (Diagram 4 — `flowchart`)

Traces `SEC-WIFI-001`, `FR-WIFI-006`; enforces WPA3-only policy *(assumption)*.

```mermaid
flowchart TD
  START["Guest association request"] --> POL["Firewall and VLAN policy loaded"]
  POL -- "No" --> FS["Fail-safe: keep AP disabled and report U3000"]
  POL -- "Yes" --> WPA["WPA3 SAE handshake valid"]
  WPA -- "No" --> REJ["Reject association and log security event"]
  WPA -- "Yes" --> SHED["Shed level low and no eCall priority"]
  SHED -- "No" --> OFF["Fail-safe: disable hotspot within 100 ms"]
  SHED -- "Yes" --> VLAN["Assign guest VLAN with client isolation"]
  VLAN --> NAT["NAT only and no safety-bus route"]
  NAT --> MON["Monitor for anomaly"]
  MON -- "Anomaly detected" --> QUAR["Fail-safe: quarantine VLAN and disable AP"]
  MON -- "Normal" --> OK["Guest session active"]
  FS --> END["End"]
  REJ --> END
  OFF --> END
  QUAR --> END
  OK --> END
```

#### 5.1.3 Interaction sequence — boot, guest session and shed (Diagram 5 — `sequenceDiagram`)

Traces `UC-WIFI-002`, `UC-WIFI-006`, `IF-WIFI-001`.

```mermaid
sequenceDiagram
  participant PWR as "ECU-EN-PWR"
  participant SEC as "ECU-SY-SEC and ECU-NW-FW"
  participant AP as "SWC-IF-WIFI-AP"
  participant CLT as "Guest phone"
  participant ECL as "ECU-IF-ECL"
  participant IDS as "ECU-SY-SOC"
  PWR->>AP: "power_mode = RUN"
  AP->>SEC: "Request firewall and VLAN policy"
  SEC-->>AP: "Allowlist loaded and VLAN isolated"
  CLT->>AP: "WPA3 SAE association"
  AP->>SEC: "Verify guest credential and band policy"
  SEC-->>AP: "Admitted to guest VLAN"
  AP-->>CLT: "DHCP lease with client isolation"
  ECL->>AP: "Emergency priority asserted"
  AP->>AP: "Disable hotspot and clear guest leases"
  AP->>IDS: "gPTP-stamped containment event"
```

#### 5.1.4 State machine — AP containment states (Diagram 6 — `stateDiagram-v2`)

```mermaid
stateDiagram-v2
  state "AP_Disabled" as A0
  state "Policy_Sync" as A1
  state "Beaconing" as A2
  state "Guest_Associated" as A3
  state "Quarantine" as A4
  [*] --> A0: "Boot"
  A0 --> A1: "KL30 stable"
  A1 --> A2: "Policy loaded"
  A1 --> A4: "Policy invalid"
  A2 --> A3: "WPA3 admission"
  A3 --> A2: "Guest disconnected"
  A3 --> A4: "Rogue client or VLAN escape"
  A2 --> A4: "RF jam detected"
  A4 --> A1: "Containment reset"
  A2 --> A0: "Shed or eCall priority"
  A3 --> A0: "Shed or eCall priority"
```

#### 5.1.5 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR AP `SWC-IF-WIFI-AP`, QM, `ZCU-FL` | D5 §6 + *(assumption)* |
| Inputs | `power_mode`, `shed_level` (CAN FD E2E), `ecall_active`, firewall/VLAN rules, regional channel/power coding | [R1][R6] |
| Outputs | `hotspot_state`, guest VLAN flows, IdsM events, Dem events | D5 §6 signal set + *(assumption)* |
| Scheduling | 100 ms policy/supervision task *(illustrative)*; event-driven association with 100 ms shed shutdown *(illustrative)* | *(illustrative)* |
| Calibration | Channel plan, max TX power per UN R10 RF statement [R1], client isolation timer *(illustrative)*, shed priority | [R1] + *(illustrative)* |
| Failure modes / DTC | Lost `power_mode` `U0100` *(illustrative)*; RF/antenna fault `U2101` *(illustrative)*; policy violation `U3000` *(illustrative)*; internal fault `B1342` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x19` / `0x22` DID `hotspot_state` and `F190` / `F195`; `0x31` WPA3 self-test requires `0x29` Authentication; `0x85` never masks security events | [R5][R6] |

### 5.2 `SWC-IF-WIFI-PROJ` — Smartphone Projection & VSS/VISS Broker

**Responsibility:** Authenticate projection peers, manage TLS 1.3 and session keys, broker allowlisted VSS/VISS signals through `ECU-NW-CGW`, and request audio focus from `ECU-IF-MFM`. AUTOSAR **Adaptive (AP)** QM partition on `ZCU-FL`. Traces `FR-WIFI-003`, `SEC-WIFI-002`, `IF-WIFI-002`, `IF-WIFI-003`.

#### 5.2.1 Block architecture (Diagram 7 — `flowchart`)

```mermaid
flowchart TD
  BT["BLE discovery and pairing"] --> AUTH["TLS 1.3 and certificate check"]
  WFD["Wi-Fi Direct projection link"] --> AUTH
  AUTH --> SESS["Projection session and key manager"]
  SE["Secure element key store"] --> SESS
  SESS --> VSS["Automotive API Gateway VSS VISS client"]
  GW["ECU-NW-CGW allowlist"] <--> VSS
  SESS --> PUB["phone_proj and media_request publisher"]
  PUB --> ICU["ECU-IF-ICU and ECU-IF-MFM"]
  SESS --> DKEY["Signed UWB ranging key handle to ECU-IF-DKEY"]
  AUTH -- "Auth failed" --> FS["Fail-safe: deny session and emit IdsM event"]
  VSS -- "Write outside allowlist" --> FS
```

#### 5.2.2 Decision flowchart — projection authorisation and fail-safe branch (Diagram 8 — `flowchart`)

Traces `SEC-WIFI-002`, `FR-WIFI-003`, `SAF-WIFI-003`.

```mermaid
flowchart TD
  START["Projection session request"] --> CERT["Peer certificate and TLS 1.3 valid"]
  CERT -- "No" --> FS["Fail-safe: deny session and log IdsM event"]
  CERT -- "Yes" --> GW["VSS VISS allowlist permits requested signals"]
  GW -- "No" --> DENY["Fail-safe: reject signal write with NRC style denial"]
  GW -- "Yes" --> FOCUS["Audio focus token granted by ECU-IF-MFM"]
  FOCUS -- "No" --> HOLD["Hold media and keep driver warning priority"]
  FOCUS -- "Yes" --> ACTIVE["Publish phone_proj and allowlisted VSS fields"]
  ACTIVE --> REVOKE["Cert expired or ranging anomaly"]
  REVOKE -- "Yes" --> TEAR["Fail-safe: tear down session and revoke key handle"]
  REVOKE -- "No" --> ACTIVE
  FS --> END["End"]
  DENY --> END
  HOLD --> END
  TEAR --> END
```

#### 5.2.3 Interaction sequence — projection attach, VSS query and teardown (Diagram 9 — `sequenceDiagram`)

Traces `UC-WIFI-003`, `IF-WIFI-002`, `SEC-WIFI-002`.

```mermaid
sequenceDiagram
  participant CLT as "Projection client"
  participant PROJ as "SWC-IF-WIFI-PROJ"
  participant SEC as "Secure element"
  participant GW as "Automotive API Gateway"
  participant MFM as "ECU-IF-MFM"
  participant ICU as "ECU-IF-ICU"
  CLT->>PROJ: "BLE discovery and Wi-Fi Direct link"
  PROJ->>SEC: "Verify peer certificate and session key"
  SEC-->>PROJ: "Authenticated key handle"
  PROJ->>GW: "Request VSS VISS read allowlist"
  GW-->>PROJ: "Authorised signal set"
  PROJ->>MFM: "Request audio focus token"
  MFM-->>PROJ: "Focus granted or deferred"
  PROJ-->>ICU: "Publish phone_proj and allowlisted signals"
  CLT->>PROJ: "Attempt safety-signal write"
  PROJ-->>CLT: "Denied and IdsM event raised"
  PROJ->>SEC: "Teardown and revoke key handle"
```

#### 5.2.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR AP `SWC-IF-WIFI-PROJ`, QM, `ZCU-FL` | D5 §6 + *(assumption)* |
| Inputs | BLE/Wi-Fi Direct peer identity, TLS 1.3 credentials, secure-element key handles, VSS/VISS allowlist, `audio_focus_token` | [R6][R8] |
| Outputs | `phone_proj`, `uwb_range` relay to `ECU-IF-DKEY`, allowlisted VSS queries, IdsM events | D5 §6 + *(assumption)* |
| Scheduling | Event-driven session setup within 300 ms *(illustrative)*; 100 ms key-expiry check *(illustrative)* | *(illustrative)* |
| Calibration | Ranging key lifetime 12 h [R8], session inactivity timeout *(illustrative 5 min)*, VSS/VISS permission map | [R8] + *(illustrative)* |
| Failure modes / DTC | Authentication failure or revoked cert `U3000` *(illustrative)*; projection link loss `U2101` *(illustrative)*; internal fault `B1342` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x22` `phone_proj` DID; `0x29` Authentication before `0x2E` pairing-policy writes; `0x27` SecurityAccess remains distinct legacy service [R5] | [R5] + *(assumption)* |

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

