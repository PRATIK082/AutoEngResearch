# ECU-IF-TEL Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-tel.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-tel.md).

## 1. ECU working concept, placement gates, host and envelope

### 1.1 Working concept

`ECU-IF-TEL` is the vehicle's single controlled boundary to public cellular, V2X radio and back-end networks. Its working concept is a **two-tier shared telematics function** (`SHARED` placement in the canonical catalogue):

1. **Physical radio rim on `ZCU-FL`:** 5G/LTE modem, UICC/eUICC, GNSS receiver, C-V2X PC5/Uu radio front-end, Wi-Fi/Bluetooth combo radio, eCall backup supply, RF antennas and an HSM/secure element. Antenna and radio-channel termination stay in the front-left zone to minimise RF cable loss and to keep crash-survivable eCall components physically separable from the central compute host [R1][R4].
2. **Service and policy supervisor on `HPC-CENTRAL`:** mutual TLS 1.3 back-end tunnel termination, V2X/security credential lifecycle, firewall allowlist, MACsec key management, DoIP/SOVD diagnostic gateway, OTA/UCM orchestration and security-event collection [R3][R6][R7][R8].

Three safety/security invariants govern every design decision:

- **Emergency priority:** an ongoing IMS emergency session (including eCall) is prioritised over V2X communication over the PC5 reference point [R1]; load shedding never removes the eCall supply path before cabin convenience loads [R4].
- **No unmediated internet for QM guests:** all external payloads are inspected and re-published as allowlisted `ara::com` / SOME/IP services through `ECU-NW-CGW` and `ECU-SY-SEC`; no cockpit QM guest receives a raw modem socket [R3].
- **V2X boundary discipline:** `ECU-IF-TEL` supplies PC5/Uu radio-path authorisation, credential/key-state supervision and `v2x_link_quality` / `cam_relay` context; V2X safety-message origination (CAM/DENM/BSM) remains in `ECU-AD-V2X` per `IF-IF-004` of the D5 domain baseline.

### 1.2 Placement gate evaluation (G1-G5)

| Gate | Question | Decision for `ECU-IF-TEL` | Rationale |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms / fail-safe actuator loop? | **Not triggered** *(assumption)* | `ECU-IF-TEL` has no direct actuator loop; relay supervision is ASIL-B *(illustrative)* and eCall is regulated availability rather than a sub-20 ms control loop [R4] |
| `G2` | Regional I/O, local bus, high channel count, local power switching? | **Active — primary** | Antennas, UICC, GNSS, Wi-Fi combo, eCall backup supply and the `ZCU-FL` local power switches are physical zone I/O |
| `G3` | Cross-zone fusion, cloud/PKI, OTA campaign, central orchestration? | **Active — service tier** | Back-end TLS tunnel, PKI/credential policy, UCM/OTA and DoIP/SOVD are consolidated on `HPC-CENTRAL` [R3][R7][R8] |
| `G4` | Safety redundancy or variant portability with independent power/clock? | **Active — supervisor** | Independent eCall backup power and post-impact clock/reference keep MSD and voice available; supervisor state is mirrored to `HPC-CENTRAL` [R4] |
| `G5` | Certified legacy black-box algorithm retained? | **Not triggered** *(assumption)* | No certified legacy modem or eCall black box is carried over; if a certified eCall AECC is reused, G5 activates and integration moves behind the secured gateway [R4] |

**Active gate set:** `G2 + G3 + G4` — consistent with the D5 domain derivation (18/18 D5 IDs) and the canonical catalogue entry `ECU-IF-TEL | Telematics Control Unit | USER-32 | ZCU-FL / HPC-CENTRAL | 5G/LTE modem SoC | SOME/IP, TLS 1.3, DoIP | ASIL-B | SHARED`.

### 1.3 Host, SoC class, stack and power/thermal envelope

| Attribute | Allocation | Source / marker |
|---|---|---|
| Primary physical host | `ZCU-FL` radio rim (modem, GNSS, PC5/Uu, Wi-Fi, UICC, backup supply) | Catalogue + D5 baseline (2026-12-26) |
| Supervisor host | `HPC-CENTRAL` service partition (TLS/PKI, firewall, DM, UCM) | Catalogue `SHARED` + D5 §6 |
| SoC class *(illustrative selection)* | 5G/LTE modem SoC with integrated GNSS and PC5 sidelink baseband, external HSM/secure element, separate Wi-Fi/Bluetooth combo die, backup supercapacitor or Li cell | Catalogue `5G/LTE modem SoC`; part selection *(assumption)* |
| Software stack | AUTOSAR Classic for the hard real-time eCall trigger and power supervisor *(assumption)*; AUTOSAR Adaptive `ara::com` (SOME/IP + SOME/IP-SD), `ara::diag` (UDS/DoIP/SOVD), `ara::ucm` on the central service tier [R6][R7] | [R6][R7] + *(assumption)* partition split |
| External protocols | 5G NR/LTE Uu, LTE/NR PC5 sidelink, IMS voice/eCall, TLS 1.3, Wi-Fi WPA3 hotspot, GNSS, DoIP ISO 13400-2, gPTP | [R1][R2][R6] + D5 `IF-IF-001` |
| Nominal supply / peak TX current | 12 V nominal LV bus *(illustrative)*; peak cellular TX burst 2.5 A at 12 V *(illustrative)*; average active 6 W *(illustrative)*; eCall voice+MSD continuous draw from backup supply sized to UN R144 duty cycle [R4] | *(illustrative)* except [R4] duty profile |
| UN R144 backup-power duty | >= 5 min voice communication, then 60 min call-back idle (registered in network), then >= 5 min voice communication; demonstrated by test, calculation or simulation | [R4] para 7.6.1 / 26.7 / 35.9.1 |
| Sleep / quiescent | < 0.05 W for eCall stay-alive standby *(assumption)*; ZCU-FL modem sleep < 0.2 W *(illustrative)* | D5 `ENV-IF-004` + *(assumption)* |
| Thermal envelope | Modem junction limit 105 degC *(illustrative)*; RF power derate above 90 degC *(illustrative)*; eCall components must survive the prescribed impact test [R4] | *(illustrative)* except [R4] para 7.7 / 35.10 |
| EMC / environment | UN R10 EMC type approval; ISO 16750 / LV 124 load-dump and transient immunity | D5 `ENV-IF-001` (repository baseline) |

### 1.4 Variant applicability

| Variant | Modem / data | V2X PC5 relay context | eCall | Wi-Fi hotspot | Notes |
|---|---|---|---|---|---|
| `VAR-CEV-001` (compact EV) | 5G/LTE data retained *(assumption)* | Optional / disabled *(assumption)* | **Mandatory** [R4] | Disabled or 2.4 GHz only *(assumption)* | Retains telematics and eCall per D5 `VAR-IF-001` |
| `VAR-PSUV-001` (premium SUV) | 5G NR + LTE fallback *(assumption)* | Enabled with `ECU-AD-V2X` relay context [R1] | **Mandatory** [R4] | Dual-band WPA3 guest VLAN *(assumption)* | Full feature content per D5 `VAR-IF-002` |
| `VAR-CVAN-001` (commercial van) | 5G/LTE fleet telematics *(assumption)* | Fleet Uu unicast only *(assumption)* | **Mandatory where in UN R144 vehicle scope** [R4] | Cabin hotspot restricted / service-only *(assumption)* | Retains telematics and eCall per D5 `VAR-IF-003` |

### 1.5 Overall ECU block architecture (Diagram 1 — `flowchart`)

Traces `SYS2-TEL-001`, `HWE-TEL-001`, `SAF-TEL-001`, `SEC-TEL-001`.

```mermaid
flowchart LR
  subgraph RIM["ZCU-FL physical radio rim"]
    ANT["Antennas 5G GNSS PC5 Wi-Fi"]
    RF["RF front-end and PA"]
    MOD["SWC-IF-TEL-MODEM"]
    GNSS["GNSS receiver and backup supply"]
    SE["HSM and eUICC secure element"]
    ECL["SWC-IF-TEL-ECLDIAG"]
  end
  subgraph CENTRAL["HPC-CENTRAL service tier"]
    V2XSEC["SWC-IF-TEL-V2XSEC"]
    CGW["ECU-NW-CGW service gateway"]
    SEC["ECU-SY-SEC firewall and IDS"]
    DEM["ECU-SY-DEM and UCM"]
    PKI["ECU-SY-PKI certificate authority client"]
  end
  subgraph PEERS["Vehicle peers"]
    ADV2X["ECU-AD-V2X message origination"]
    SRS["ECU-CH-SRS crash signal"]
    PWR["ECU-EN-PWR power mode"]
    DIAG["ECU-NW-DIAG tester"]
  end
  ANT --> RF
  RF --> MOD
  GNSS --> MOD
  GNSS --> ECL
  SE --> V2XSEC
  MOD -- "SOME/IP over 100BASE-T1" --> CGW
  MOD -- "v2x_link_quality and PC5 path status" --> ADV2X
  ECL -- "MSD and emergency IMS priority" --> MOD
  SRS -- "E2E protected crash signal" --> ECL
  PWR -- "power_mode and shed_level" --> ECL
  CGW <--> V2XSEC
  V2XSEC <--> PKI
  V2XSEC --> SEC
  DEM <--> ECL
  DIAG -- "UDS over DoIP and SOVD" --> DEM
```

---
