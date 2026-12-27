# ECU-IF-WIFI Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-wifi.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-wifi.md).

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
