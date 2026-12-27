# ECU-IF-WIFI Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-wifi.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-wifi.md).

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
