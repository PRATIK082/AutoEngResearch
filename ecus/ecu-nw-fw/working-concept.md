# ECU-NW-FW Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-fw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-fw.md).

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Working concept (SYS.1 / SYS.2)

`ECU-NW-FW` is the inline **trust-boundary enforcement vECU** of the SDV backbone. It separates external and consumer-facing networks (OBD/DoIP diagnostics, telematics/V2X, infotainment QM VLANs) from safety-relevant control and sensor VLANs, applying deny-by-default packet/service rules, Layer-2 cryptographic link protection and intrusion event qualification. It hosts no vehicle actuation algorithm: like `ECU-NW-CGW`, its authority is *transport admission*, while G1/G4 safety islands retain braking, steering, airbag, HV contactor and propulsion inhibition locally ([sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4).

Four cooperating software components realise the working concept:

| SWC ID | Name | Primary standards | Safety / security target *(illustrative)* |
|---|---|---|---|
| `SWC-NW-FW-POLICY` | Deny-by-Default Rule Engine & Trust-Zone Map | AUTOSAR AP R24-11 Firewall, ISO/SAE 21434, UN R155 | ASIL-B / SEC |
| `SWC-NW-FW-MACSEC` | MACsec / MKA & SecOC Link Protection | IEEE 802.1AE-2018, IEEE 802.1X-2020, AUTOSAR AP R24-11 MACsec, SecOC | SEC / ASIL-B support |
| `SWC-NW-FW-IDSM` | Security Sensor Qualification & IDS Mirror | AUTOSAR AP R24-11 IdsM, FO RS Intrusion Detection System, ISO/SAE 21434 | SEC / QM |
| `SWC-NW-FW-RATELIM` | Token-Bucket Admission & Safety Allowlist Guard | ITU-T X.1381, IEEE 802.1Qci, ISO 13400-2:2025 | ASIL-B / SEC |

Operating principle: on authenticated wake (`UC-FW-001`, traced to `UC-NW-001` and `UC-NW-008`), the firewall loads its HSM-verified signed rule table and checks dual-inverted policy CRC before opening any port. In `RUN`, frames crossing trust zones are matched against VLAN membership, source/destination MAC, CAN ID (for translated PDU groups), SOME/IP service ID/instance and DoIP logical address; only explicit allowlist entries pass. Backbone links terminate **IEEE 802.1AE MACsec** point-to-point with MKA (IEEE 802.1X-2020) secure channels, SecTAG EtherType `0x88E5`, SCI and ICV, while CAN FD rim groups carry AUTOSAR SecOC freshness/MAC. Suspicious events are reported as **SEv** to AUTOSAR AP `IdsM`, filtered into **QSEv** and forwarded to local Security Event Memory (Sem) and the back-end `IdsR`; an IDS mirror port copies selected traffic for offline/deep analysis. On policy CRC mismatch, rule-engine health loss or admission storm, the firewall **fails closed for external/consumer zones while preserving a minimal hardcoded safety allowlist** for `ZoneHeartbeat`, `StbM` time distribution and G1/G4 supervision flags; no external write or actuator command can traverse the boundary.

```mermaid
flowchart LR
  EXT["External and consumer zones OBD telematics V2X QM VLAN"]
  VEH["Vehicle intent and TARA CSMS policy"]
  FW["ECU-NW-FW inline trust boundary"]
  SW["ECU-NW-SW TSN switch fabric"]
  CGW["ECU-NW-CGW S2S and DoIP gateway"]
  SAFE["G1 G4 local safety islands"]
  DIAG["Workshop tester DoIP"]
  VEH --> FW
  EXT --> FW
  DIAG -->|"Physical activation line"| FW
  FW -->|"Deny by default MACsec and ACL"| SW
  FW -->|"Allowlisted service and diagnostic paths"| CGW
  CGW -->|"Supervision and sync flags only"| SAFE
  FW -->|"QSEv and mirror copy"| IDS["Sem and IdsR IDS backend"]
  SW -->|"Replicated event mirror"| IDS
```

Traces `DOM-NW-001`, `SYS1-NW-001`, `UC-NW-008`, `REQ-NW-SEC-001`, `REQ-NW-SEC-002`, `SEC-SDV-002`.

### 1.2 Placement gate decision G1–G5

Placement gates follow [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4 and [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §1. `ECU-NW-FW` resolves to **G3 + G4 (`SHARED`)** as a vECU on `HPC-CENTRAL` (or as an inline physical appliance per `G7` calibration), with a strict G1 boundary.

| Gate | Criterion | Application to `ECU-NW-FW` |
|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Boundary only.** Firewall never closes actuator loops; its hardcoded safety allowlist protects heartbeat/time/super vision transport to G1 islands. |
| `G2` | Regional I/O, LIN/CAN FD rim, local power switching | Served by `ZCU-*`; firewall filters translated PDU groups, not physical rim drivers. |
| `G3` | Cross-zone policy, trust-zone segmentation, IDS correlation | **Primary.** Deny-by-default rules, MACsec/MKA, rate limiting and IdsM qualification execute on `HPC-CENTRAL`. |
| `G4` | Safety redundancy / variant portability | **Shared.** Dual-inverted rule CRC, HSM-backed last-known-good policy, preserved safety allowlist on fail-closed. |
| `G5` | Legacy certified black-box algorithm | **Boundary only.** Legacy ECU traffic is allowlisted by CAN ID and diagnostic address; no algorithm re-hosting. |

```mermaid
flowchart TD
  START["New communication path or service"]
  G1{"ASIL-D actuator loop under 20 ms"}
  G2{"Regional rim I-O channel"}
  G3{"Cross trust zone or external ingress"}
  G4{"Policy fault tolerance requirement"}
  G5{"Legacy certified black box"}
  EDGE["G1 retain on local safety island"]
  ZONE["G2 allocate to ZCU"]
  FW["G3 plus G4 enforce at ECU-NW-FW"]
  SEC["G5 allowlist through firewall boundary"]
  START --> G1
  G1 -->|"Yes"| EDGE
  G1 -->|"No"| G2
  G2 -->|"Yes"| ZONE
  G2 -->|"No"| G3
  G3 -->|"Yes"| G4
  G4 -->|"Yes or No"| FW
  G3 -->|"No"| G5
  G5 -->|"Yes"| SEC
```

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation | Evidence / status |
|---|---|---|
| Host | `HPC-CENTRAL` (central vehicle orchestration HPC); physical vs virtual partition is an OEM calibration decision (`G7`) | Catalogue §8; [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §6 G7 |
| SoC class | Gateway security MCU/SoC with HSM, TCAM rule engine, packet acceleration and MACsec-capable PHYs; catalogue representative `S32G3` + HSE_H | MACsec PHYs TJA1104 (100BASE-T1) / TJA1121 (1000BASE-T1) and BrightLANE Q3244 (2.5/5/10GBASE-T1 with integrated MACsec); [NXP central compute](https://www.nxp.com/applications/CENTRAL-COMPUTE?tid=vancentral-compute), [Infineon Q3244](https://www.infineon.com/assets/row/public/documents/10/45/brightlane-q3244-automotive-pb.pdf), accessed 2026-12-26 *(illustrative silicon selection)* |
| OS / stack | AUTOSAR AP R24-11 Firewall functional cluster (`AUTOSAR_AP_SWS_Firewall.pdf`), IdsM (`AUTOSAR_AP_SWS_IntrusionDetectionSystemManager.pdf`), MACsec/MKA explanation (`AUTOSAR_AP_EXP_MACsec.pdf`), IPsec guidelines, `ara::crypto`; CP peer SecOC/IdsM on ZCU/CGW | AUTOSAR AP R24-11 Release Overview, accessed 2026-12-26 |
| Bus / PHY | 100/1000BASE-T1 (IEEE 802.3bw/bp), optional 2.5/5/10GBASE-T1 (802.3ch) on ADS aggregation ports; MACsec EtherType `0x88E5`; CAN FD SecOC group protection via CGW | IEEE 802.1AE-2018; AUTOSAR AP R24-11 EXP MACsec, accessed 2026-12-26 |
| Electrical | 9–16 V nominal, cold-crank recovery down to 6 V *(illustrative)*; sleep quiescent <= 5 mA *(illustrative)*; ISO 16750 / LV 124 / UN R10 *(variant test plan pending)* | *(illustrative / assumption)* |
| Thermal / power | Typical 4–9 W, peak <= 14 W for inline security appliance *(illustrative)*; junction <= 125 °C *(sourced silicon class limit)*; hosted vECU shares `HPC-CENTRAL` cold plate | `REQ-NW-ENV-001`; *(illustrative)* |
| Memory budget | <= 4096 TCAM policy rules, <= 2048 active MACsec secure channels *(illustrative)*; HSM key slots per variant | *(illustrative)* pending silicon selection |

### 1.4 Variant applicability

| Variant | Applicability of `ECU-NW-FW` |
|---|---|
| `VAR-CEV-001` (battery electric) | Full policy set: MACsec on backbone and HV/charging VLANs, SecOC on charging PDUs, DoIP logical-address allowlist, IdsM QSEv forwarding, standalone inline firewall appliance *(assumption)*. |
| `VAR-PSUV-001` (premium ICE / PHEV) | Full policy set plus G5 legacy powertrain CAN FD ID allowlists and telematics/V2X quarantine VLAN. |
| `VAR-CVAN-001` (commercial van) | Reduced rule table and single MACsec domain per trunk *(assumption)*, extended fleet-diagnostic allowlist, IDS mirror retained but QSEv back-end reporting gated by CSMS policy. |

All variants share one signed policy schema and one hardcoded safety allowlist; variant selection occurs at boot from the CRC-checked active A/B slot with last-known-good fallback (`REQ-FW-CFG-001`).

---
