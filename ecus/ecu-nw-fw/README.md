# ECU-NW-FW ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-fw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-fw.md).

# ECU-NW-FW — Firewall & Security ECU: Per-ECU V-Model Dossier

**Canonical ID:** `ECU-NW-FW` (USER-56, [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §8, domain D7)  
**Layer:** `01d` living engineering handbook — per-ECU deep dossier  
**Baseline:** [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) · [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) · [SDV V-Model Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Status:** Approved V-Model chain (`DOM` → `SYS.1` → `SYS.2` → `HWE` → `SWE.1`..`SWE.4`)  
**Research date / access date:** 2026-12-26  

---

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

## 2. Use Cases and Mandatory Requirement Catalogue

### 2.1 Use cases (`UC-FW-*`)

| UC ID | Use case | Actors | Trigger | Main flow | Postcondition | Trace |
|---|---|---|---|---|---|---|
| `UC-FW-001` | Secure boot and signed policy activation | `ECU-NW-FW`, HSM, `HPC-CENTRAL` | Authenticated wake | HSM verify boot chain → dual-inverted rule CRC → MKA secure-channel establishment → deny-by-default ingress enable | Only authorised trust-zone paths open | `UC-NW-001`, `REQ-NW-SEC-001` |
| `UC-FW-002` | Inter-zone frame and service admission | `ZCU-*`, `HPC-*`, `SWC-NW-FW-POLICY` | Frame or SOME/IP event crosses VLAN boundary | VLAN/MAC/service-ID/CAN-ID lookup → MACsec/SecOC verify → token bucket → allow or drop → SEv on deny | No unauthorised traffic reaches control VLAN | `UC-NW-008`, `REQ-NW-SEC-001` |
| `UC-FW-003` | MACsec link protection and MKA rekey | `SWC-NW-FW-MACSEC`, peer PHY/MAC, MKA daemon | Secure channel timer or link up | CAK from HSM → MKA key derivation → SCI/SAN installation → SecTAG/ICV verification → rekey on expiry | Tampered frames dropped, link confidentiality/integrity maintained | `REQ-NW-SEC-002`, `SEC-SDV-002` |
| `UC-FW-004` | Diagnostic ingress quarantine and rate limiting | Workshop tester, `ECU-NW-DIAG`, `SWC-NW-FW-RATELIM` | OBD activation line or UDP 13400 discovery | Physical activation check → DoIP logical-address allowlist → token bucket → forward to `ECU-NW-DIAG` or drop and report | Activation floods cannot starve safety trunks | `UC-NW-010`, `REQ-NW-SEC-003` |
| `UC-FW-005` | Intrusion event qualification and reporting | Security sensors, `SWC-NW-FW-IDSM`, Sem/IdsR | MACsec ICV failure, ACL deny, scan burst | SEv receipt with context data → IdsM filter chain → QSEv → local Sem persist and IdsR report → IDS mirror capture | Timestamped forensic evidence available | `SEC-SDV-002`, `SEC-NET-105` |
| `UC-FW-006` | Policy fault fail-closed with safety allowlist | `SWC-NW-FW-POLICY`, `ECU-SY-SAFE` | Rule CRC mismatch, TCAM health fault or CPU overload | Inhibit external/consumer ingress → load last-known-good policy → keep hardcoded heartbeat/time/super vision allowlist → Dem/SEv report | No external writes; local safety unaffected | `REQ-NW-SEC-001`, `REQ-NW-SF-002` |

### 2.2 Mandatory requirement types (30 rows)

All eight mandatory types from [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) §3 are covered. Every unsourced numeric value is marked *(illustrative)* or *(assumption)*.

#### 2.2.1 Functional requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-FW-FR-001` | `ECU-NW-FW` shall enforce deny-by-default admission on VLAN membership, source/destination MAC, CAN ID groups, SOME/IP service ID/instance and DoIP logical address using an HSM-verified signed rule table. | UN R155 critical-element boundary; `REQ-NW-SEC-001` | ASIL-B / SEC / P1 | `REQ-NW-SEC-001`, `SEC-SDV-002` | `ITP-FW-001` negative allowlist matrix |
| `REQ-FW-FR-002` | The firewall shall terminate IEEE 802.1AE MACsec on configured point-to-point backbone links with MKA (IEEE 802.1X-2020), SecTAG EtherType `0x88E5`, SCI, optional XPN and ICV verification; non-compliant frames shall be dropped. | AUTOSAR AP R24-11 EXP MACsec §7; `REQ-NW-SEC-002` | SEC / P1 | `REQ-NW-SEC-002`, IEEE 802.1AE-2018 | `STP-FW-002` wire capture + ICV tamper |
| `REQ-FW-FR-003` | `SWC-NW-FW-IDSM` shall collect SEv from firewall, MACsec and gateway security sensors, apply configurable filter chains and emit QSEv to local Sem and the IdsR via IDS protocol with `StbM` timestamps. | AUTOSAR FO RS Intrusion Detection System §1.3; AP IdsM | SEC / P2 | `REQ-NW-SEC-004`, `SEC-NET-105` | `ITP-FW-002` SEv-to-QSEv test |
| `REQ-FW-FR-004` | The firewall shall provide a dedicated IDS mirror output for selected traffic and shall not act as an inline blocker on the mirror path. | Intrusion analysis without safety-path latency penalty | QM / SEC / P3 | `REQ-NW-SEC-004`, [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §7 | Mirror-port capture conformance |

#### 2.2.2 Performance and timing requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-FW-PERF-001` | Inline rule lookup and MACsec verification shall add <= 50 us per frame *(illustrative)* at 1000BASE-T1 line rate with TCAM hardware offload; steering/control class-A windows shall remain inside 802.1Qbv budgets. | Bounded latency preservation on safety trunks | ASIL-B *(illustrative)* / P1 | `REQ-NW-PERF-002`, IEEE 802.1DG-2025 | `STP-FW-001` timestamped latency bench |
| `REQ-FW-PERF-002` | MKA secure-channel rekey shall complete within <= 250 ms *(illustrative)* without dropping class-A streams; MACsec channel statistics shall be readable within <= 100 ms *(illustrative)*. | Link availability during key rotation | SEC / P2 | AUTOSAR AP R24-11 EXP MACsec §7 | `STP-FW-002` rekey HIL |
| `REQ-FW-PERF-003` | Admission token buckets shall rate-limit external ingress to *(illustrative)* 100 frames/s with burst 20 per source while preserving the hardcoded safety allowlist at full rate. | Availability under flood | ASIL-B *(illustrative)* / P2 | `REQ-NW-SEC-001`, `SEC-SDV-002` | `ITP-FW-002` flood + heart beat check |
| `REQ-FW-PERF-004` | IdsM filter-chain qualification and Sem persistence shall complete within <= 500 ms *(illustrative)* for high-severity QSEv with `StbM` timestamp correlation <= 1 ms *(illustrative)*. | Forensic timeliness | SEC / P3 | `REQ-NW-SEC-004` | `ITP-FW-002` QSEv timing |

#### 2.2.3 Safety requirements (ISO 26262:2018)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-FW-SF-001` | No firewall fault, rule misconfiguration or fail-closed reaction shall remove braking, steering, airbag, HV contactor or propulsion-inhibition loops; these stay on G1/G4 local islands. | Transport-only authority; `REQ-NW-SF-001` | ASIL-D *(illustrative)* / P1 | `REQ-NW-SF-001`, `SF-SDV-001` | FMEA/FTA + `ATP-FW-003` |
| `REQ-FW-SF-002` | On rule-table CRC mismatch, TCAM health fault or rule-engine watchdog expiry, external and consumer ingress shall be inhibited within FTTI <= 20 ms *(illustrative)* while the hardcoded safety allowlist for `ZoneHeartbeat`, `StbM` and supervision flags remains active. | Fail-closed without creating a safety loss | ASIL-D *(illustrative)* / P1 | `REQ-NW-SF-004`, `REQ-NW-SEC-001` | `UTP-FW-001` fault injection |
| `REQ-FW-SF-003` | Policy rule state and fail-closed bitmap shall be stored dual-inverted with independent CRC and monitored by the lockstep real-time core, with freedom from interference against QM IDS/mirror workloads. | ISO 26262-6 Annex D/E; FFI | ASIL-D *(illustrative)* / P1 | `REQ-NW-SF-004`, `HWE-SDV-003` | `UTP-FW-003` MC/DC + FFI stress |

#### 2.2.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-FW-SEC-001` | Signed rule tables, CAK/MKA keys and safety allowlist shall reside in HSM-protected storage; no unauthenticated diagnostic service shall modify policy, key material or MACsec channel configuration. | AUTOSAR AP R24-11 EXP MACsec §6-7; UN R155 | SEC / P1 | `REQ-NW-SEC-001`, `REQ-NW-SEC-002` | `STP-FW-002` auth bypass test |
| `REQ-FW-SEC-002` | All policy or crypto configuration writes shall require UDS `0x29` Authentication (preferred over `0x27` SecurityAccess for legacy workshop compatibility), standstill < 5 km/h *(illustrative)* and voltage plausibility; deny shall emit NRC `0x33`/`0x34` *(illustrative)*. | ISO 14229-1:2026; UN R156 SUMS | SEC / P1 | `REQ-NW-SEC-003`, `REQ-NW-CFG-004` | `STP-FW-002` UDS auth sweep |
| `REQ-FW-SEC-003` | MACsec integrity-only or integrity-plus-confidentiality mode, XPN and unprotected-traffic exceptions shall be explicit signed configuration per trust zone; IPsec shall protect tunneled external links where configured *(assumption)*. | AUTOSAR AP R24-11 EXP MACsec / IPsec; ITU-T X.1381 | SEC / P1 | `REQ-NW-SEC-002`, ITU-T X.1381 | Policy audit + wire capture |
| `REQ-FW-SEC-004` | Denied frames, MACsec ICV failures, activation storms and unlisted SOME/IP-SD offers shall generate SEv/QSEv without fabricating target-ECU DTCs, and shall be rate-limited to prevent log flooding. | ISO/SAE 21434 TARA; `REQ-NW-DIAG-003` | SEC / P2 | `REQ-NW-SEC-004`, `REQ-NW-DIAG-003` | `ITP-FW-002` log-flood test |

#### 2.2.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-FW-DIAG-001` | `ECU-NW-FW` shall report only its own Dem DFCs — `FW_POLICY_CRC`, `FW_MACSEC_CHANNEL_FAULT`, `FW_MACSEC_ICV_FAIL`, `FW_RULE_ENGINE_FAULT`, `FW_INGRESS_FLOOD`, `FW_LKG_TABLE_ACTIVE` — readable via `0x19` and UDSonIP/UDSonCAN proxy. | No proxy-path target DTC fabrication | ASIL-B *(illustrative)* / P1 | `REQ-NW-DIAG-003`, `SF-SDV-003` | `STP-FW-003` DFC sweep |
| `REQ-FW-DIAG-002` | The firewall shall support `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E` and DID readouts for active policy version, MACsec SCI/channel counters and IdsM QSEv counters *(DID/RID numbers allocated at variant freeze)*. | Workshop and forensic diagnosability | ASIL-B *(illustrative)* / P2 | `REQ-NW-DIAG-002`, `REQ-NW-CFG-004` | `STP-FW-003` UDS service sweep |
| `REQ-FW-DIAG-003` | During OTA programming the firewall shall permit authenticated `0x10 0x02`, `0x28`, `0x85 02` forwarding on allowlisted diagnostic paths and restore normal policy within <= 5 s *(illustrative)* on session end or timeout. | UN R156 safe update without leaving quarantine open | SEC / P1 | `REQ-NW-DIAG-004`, `NFR-SDV-004` | OTA abort/rollback test |
| `REQ-FW-DIAG-004` | Security events logged by IdsM/Sem shall be separated from safety DFCs and carry `StbM` time, event type and bounded context data; log overflow shall drop lowest-severity QSEv first. | ISO/SAE 21434 forensic integrity | SEC / P2 | `REQ-NW-SEC-004` | `ITP-FW-002` Sem overflow test |

#### 2.2.6 Configuration and variant requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-FW-CFG-001` | The firewall shall select one signed variant policy for `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` at boot from the A/B active slot, with last-known-good fallback on CRC/signature failure. | Variant portability and fail-closed boot | ASIL-B *(illustrative)* / P1 | `REQ-NW-CFG-001`, `REQ-NW-CFG-004` | `ATP-FW-001` variant matrix |
| `REQ-FW-CFG-002` | Trust-zone VLAN map, MACsec per-port enablement, CAK provisioning, MKA timer, token-bucket parameters and IdsM filter chains shall be configurable per OEM CSMS/TARA; policy build output shall be CRC + signature protected. | CSMS-driven calibration | SEC / P1 | `REQ-NW-CFG-004`, `SEC-SDV-003` | Policy compiler conformance diff |
| `REQ-FW-CFG-003` | The hardcoded safety allowlist shall be immutable at runtime, versioned with the signed image and verified by lockstep core + HSM at boot and on each policy reload. | Fail-safe preservation under policy fault | ASIL-D *(illustrative)* / P1 | `REQ-FW-SF-002`, `REQ-NW-SF-004` | `UTP-FW-001` allowlist tamper test |

#### 2.2.7 Interface requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-FW-IF-001` | Firewall ingress/egress shall expose VLAN-tagged 100/1000BASE-T1 (802.3bw/bp) and optional 2.5/5/10GBASE-T1 (802.3ch) MACsec-capable ports; MACsec SecTAG EtherType `0x88E5`, SCI and ICV shall be wire-conformant to IEEE 802.1AE-2018. | Layer-2 interoperability | SEC / P1 | IEEE 802.1AE-2018; `REQ-NW-IF-001` | `STP-FW-002` wire conformance |
| `REQ-FW-IF-002` | Filter rules shall consume SOME/IP-SD OfferService/SubscribeEvent entries, DoIP routing-activation payload `0x0005` and DoIP logical addresses, big-endian per AUTOSAR FO R24-11 SOME/IP; CAN FD PDU groups shall reference SecOC DataIDs. | Cross-protocol policy consistency | ASIL-B *(illustrative)* / P1 | `REQ-NW-IF-002`, `REQ-NW-SEC-001` | `ITP-FW-001` rule-conformance |
| `REQ-FW-IF-003` | IdsM shall provide `ara::com`/`SEv` reporting API to security sensors, receive `StbM` time for QSEv correlation and transmit QSEv via TCP/IP IDS protocol to `IdsR`; mirror port shall output copies of selected VLANs. | AUTOSAR AP R24-11 IdsM architecture | SEC / P2 | AUTOSAR AP R24-11 EXP SW Architecture §9.5.2 | `ITP-FW-002` API/protocol test |
| `REQ-FW-IF-004` | SecOC freshness values and MACs for legacy CAN FD groups shall be checked against CGW/ZCU key material; CAN XL (ISO 11898-1:2024, 2048 byte) framing shall not be enabled on volume rim buses *(assumption)*. | Backward compatibility and CAN XL maturity caveat | QM / P3 | [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.6, ISO 11898-1:2024 | Bench SecOC group test |

#### 2.2.8 Environmental, EMC, thermal and power requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-FW-ENV-001` | Hardware shall meet UN R10 EMC, ISO 16750 electrical/environmental loads and LV 124 component qualification *(variant-specific test plan pending)*; MACsec PHYs shall maintain BER <= 1e-12 *(802.3ch objective)* over qualified shielded links. | Regulatory and link-quality baseline | ASIL-D *(illustrative)* / P1 | `REQ-NW-ENV-003`, IEEE 802.3ch-2020 | `STP-FW-003` EMC/LV 124 + BER |
| `REQ-FW-ENV-002` | Junction temperature shall stay <= 125 °C at ambient up to 105 °C under peak crypto + TCAM load *(illustrative envelope; silicon limit sourced)*; thermal derate shall shed consumer VLANs before safety allowlist. | Preserve safety path under thermal stress | ASIL-B *(illustrative)* / P1 | `REQ-NW-ENV-001`, `REQ-NW-ENV-004` | `STP-FW-003` thermal chamber |
| `REQ-FW-ENV-003` | Policy and HSM key retention shall survive cold-crank to 6 V *(illustrative)* and power cycle without falling back to permit-all; sleep quiescent <= 5 mA *(illustrative)* with TC10 sleep on PHYs. | Fail-closed power behaviour | ASIL-D *(illustrative)* / P2 | `REQ-NW-ENV-002`, `REQ-NW-ENV-004` | `STP-FW-003` power cycling |

### 2.3 Hardware block architecture (HWE)

```mermaid
flowchart LR
  subgraph PORTS["MACsec capable Ethernet and rim"]
    P1["1000BASE-T1 and 100BASE-T1 PHYs with MACsec"]
    P2["Optional 2.5G 5G 10GBASE-T1 PHY with MACsec"]
    CAN["CAN FD transceiver via CGW SecOC groups"]
    MIR["IDS mirror output port"]
  end
  subgraph SOC["Gateway security SoC S32G3 class plus HSM"]
    TCAM["TCAM rule engine and VLAN trust-zone map"]
    CRYP["MACsec AES-GCM and MKA crypto offload"]
    HSM["HSE_H secure boot keys and policy signature"]
    M7["Cortex-M7 lockstep safety monitor"]
    A53["Cortex-A53 AP Firewall IdsM and rate limiter"]
    XRDC["XRDC isolation domains and ECC SRAM"]
  end
  subgraph EXT["External authorities"]
    SAFE["ECU-SY-SAFE independent safety gate"]
    SEM["Security Event Memory and IdsR backend"]
    GNSS["StbM time distribution from ECU-NW-TSYNC"]
  end
  P1 --> TCAM
  P2 --> CRYP
  CAN --> TCAM
  TCAM --> CRYP
  CRYP --> P1
  CRYP --> P2
  TCAM --> MIR
  HSM --> M7
  HSM --> A53
  HSM --> TCAM
  M7 --> XRDC
  A53 --> XRDC
  XRDC --> TCAM
  M7 -->|"Hardcoded safety allowlist supervision"| SAFE
  A53 -->|"QSEv over IDS protocol"| SEM
  GNSS --> A53
```

Traces `HWE-NW-001`, `REQ-FW-SF-003`, `REQ-FW-ENV-002`.

---

## 3. V-Model Chain with Paired ATP / STP / ITP / UTP

`**Status**: Approved`. Level labels follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1; IDs follow the `spec-kit-v-model` v0.7.2 schema (`REQ`, `ATP`, `SYS`, `STP`, `HAZ`, `ARCH`, `ITP`, `MOD`, `UTP`). No `Implements`-directive guard bypass is used.

| Level | Development ID | Artefact / design statement | Paired test ID | Test level and verification focus | Trace to requirements / canonical IDs | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-FW-001` | G1–G5 placement, `HPC-CENTRAL` vs inline appliance (`G7`), UN R155 CSMS/TARA scope, variants `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` | `ATP-FW-001` | Acceptance: CSMS/TARA review, variant policy matrix sign-off | `REQ-FW-CFG-001`, `DOM-NW-001`, `ECU-NW-FW` | **Approved** |
| `SYS.1` | `SYS1-FW-001` | Use cases `UC-FW-001`..`006`, trust-zone model and security goals | `ATP-FW-002` | Acceptance: vehicle HIL adversarial scenario verification | `REQ-FW-FR-001`..`004`, `REQ-FW-PERF-001`..`004`, `UC-NW-008` | **Approved** |
| `SYS.1` / HARA | `HAZ-FW-001` | HARA for rule-engine fault, fail-closed interaction, MACsec channel loss; TARA for spoofing, flood, key extraction; ASIL/SEC *(illustrative)* | `ATP-FW-003` | Acceptance: HARA/FTA/FMEA + TARA sign-off and safety-goal coverage | `REQ-FW-SF-001`..`003`, `REQ-FW-SEC-001`..`004`, `SF-SDV-001` | **Approved** |
| `SYS.2` | `SYS2-FW-001` | Allocation to `ECU-NW-FW` SWCs, trust-zone segmentation, FTTI, hardcoded safety allowlist, IDS mirror | `STP-FW-001` | System test: latency, fail-closed timing, allowlist preservation | `REQ-FW-SF-001`..`003`, `REQ-FW-PERF-001`, `REQ-FW-PERF-003`, `SYS2-NW-001` | **Approved** |
| `SYS.2` | `SYS2-FW-002` | MACsec/MKA topology, SecOC PDU groups, DoIP activation gate, QSEv back-end path | `STP-FW-002` | System test: MACsec wire conformance, ICV tamper, rekey, `0x29` auth bypass | `REQ-FW-SEC-001`..`004`, `REQ-FW-IF-001`..`004`, `SEC-SDV-002` | **Approved** |
| `HWE` | `HWE-FW-001` | Lockstep safety monitor, HSM, TCAM/crypto offload, MACsec PHYs, thermal/power envelope | `STP-FW-003` | Hardware/system test: EMC/ISO 16750/LV 124, thermal, power cycle, BER | `REQ-FW-ENV-001`..`003`, `REQ-FW-SF-003`, `HWE-NW-001` | **Approved** |
| `SWE.1` | `SWE1-FW-001` | Software requirements and SSR: deny-by-default, MACsec/MKA, IdsM filter chain, rate limit, `0x29` auth gate | `STP-FW-004` | System test of SSR, DFC/DID/RID and diagnostic behaviour with fault injection | `REQ-FW-DIAG-001`..`004`, `REQ-FW-IF-001`..`004`, `SWE1-NW-001` | **Approved** |
| `SWE.2` | `ARCH-FW-001` (`SWE2-FW-001`) | AUTOSAR AP R24-11 architecture: Firewall, IdsM, `ara::crypto`, MACsec/MKA daemon, TCP/IP IDS stack, CP SecOC peer | `ITP-FW-001` | Integration test: rule-to-TCAM compilation, SOME/IP-SD/DoIP policy, SecOC groups | `REQ-FW-FR-001`, `REQ-FW-IF-001`..`002`, `ARCH-NW-001` | **Approved** |
| `SWE.2` | `SWE2-FW-002` | MACsec channel state machine, SEv→QSEv pipeline, token-bucket and safety-allowlist partitioning | `ITP-FW-002` | Integration test: MKA rekey, IdsM filter chain, Sem/IdsR, flood and log overflow | `REQ-FW-FR-002`..`004`, `REQ-FW-PERF-002`..`004`, `REQ-FW-SEC-004` | **Approved** |
| `SWE.3` | `MOD-FW-001` (`SWE3-FW-001`) | Module design: dual-inverted policy CRC, immutable allowlist, bounds-checked rule evaluation, bounded loops | `UTP-FW-001` | Unit test: policy CRC fail-closed, allowlist tamper, deny-by-default, Dem guard | `REQ-FW-SF-002`, `REQ-FW-CFG-003`, `MOD-NW-001` | **Approved** |
| `SWE.3` | `MOD-FW-002` (`SWE3-FW-002`) | Module design: MKA state machine, ICV/XPN validation, IdsM filter chain, token bucket | `UTP-FW-002` | Unit test: replay/XPN rollback, invalid ICV, filter-chain order, burst shaping | `REQ-FW-FR-002`..`003`, `REQ-FW-PERF-003` | **Approved** |
| `SWE.4` | `SWE4-FW-001` | Code-level design: static allocation, MISRA C:2025 / CERT C guards, no dynamic memory in policy/safety units | `UTP-FW-003` | Unit test + static analysis: MC/DC on safety guards, boundary values, no undefined behaviour | `REQ-FW-SF-001`..`003`, SWE.4 rules of the standard | **Approved** |

Paired chain summary: `DOM/SYS.1 -> ATP`, `SYS.2/HWE/SWE.1 -> STP`, `SWE.2 -> ITP`, `SWE.3/SWE.4 -> UTP`.

**Implements directives:** `SWE1-FW-001` **Implements**: `SYS2-FW-001`, `SYS2-FW-002`; `ARCH-FW-001` **Implements**: `SWE1-FW-001`; `MOD-FW-001` **Implements**: `ARCH-FW-001`; `SWE4-FW-001` **Implements**: `MOD-FW-001`, `MOD-FW-002`. **Status**: Approved *(pending OEM HARA/TARA, CSMS and HIL sign-off)*.

```mermaid
flowchart LR
  subgraph AP["AUTOSAR Adaptive Platform security cluster"]
    POL["SWC-NW-FW-POLICY Firewall cluster"]
    MAC["SWC-NW-FW-MACSEC MACsec and MKA"]
    IDS["SWC-NW-FW-IDSM IdsM and QSEv"]
    RL["SWC-NW-FW-RATELIM token buckets"]
    CRY["ara-crypto and HSM keystore"]
    STB["StbM time base"]
    TCP["TCP-IP stack and IDS protocol"]
  end
  subgraph CP["AUTOSAR Classic Platform peers"]
    SEC["SecOC and E2E Transformer"]
    DEM["Dem and Dcm"]
    ETH["EthIf and Ethernet Dragonite"]
  end
  subgraph HW["TCAM and PHY plane"]
    TCAM["TCAM rule tables and immutable safety allowlist"]
    PHY["MACsec capable T1 PHYs"]
  end
  POL --> TCAM
  POL --> DEM
  RL --> TCAM
  MAC --> CRY
  MAC --> PHY
  MAC --> ETH
  IDS --> TCP
  IDS --> STB
  IDS --> DEM
  SEC -->|"CAN FD PDU group MAC"| POL
  ETH --> POL
  ETH --> MAC
  ETH --> RL
  CRY --> MAC
  CRY --> POL
```

Traces `ARCH-FW-001`, `REQ-FW-FR-001`..`003`, `REQ-FW-IF-003`.

---

## 4. Per-SWC Design

### 4.1 `SWC-NW-FW-POLICY` — Deny-by-Default Rule Engine & Trust-Zone Map

**Role:** AUTOSAR AP R24-11 Firewall functional cluster application implementing HSM-verified rule tables, VLAN trust-zone mapping, SOME/IP service-ID and DoIP logical-address admission, and the immutable hardcoded safety allowlist. **Safety/security:** ASIL-B / SEC. **Status**: Approved · `**Implements**: REQ-FW-FR-001, REQ-FW-SF-002, REQ-FW-CFG-001, REQ-FW-CFG-003`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Ingress | VLAN-tagged Ethernet frames, SOME/IP-SD entries, DoIP activation payload `0x0005`, SecOC CAN FD group status | Allow / drop decision, mirrored copy hint | HSM-signed rule table CRC; dual-inverted policy state |
| Control | Signed variant policy from `ECU-SY-UCM`, `0x29` auth result, `StbM` sync status | Active table pointer, fail-closed bitmap, Dem DFC | `0x2E`/`0x31` gated by `0x29`; LKG fallback |
| Safety | `ZoneHeartbeat`, gPTP `Sync`/`Follow_Up`, `ECU-SY-SAFE` supervision flags | Unconditional allowlist pass | Immutable, versioned with boot image |

**Scheduling:** `Runnable_FwPolicyRx` event-driven per ingress frame on AP real-time worker; `Runnable_FwPolicyCrc` 100 ms *(illustrative)*; `Runnable_FwFailClosed` watchdog <= 20 ms *(illustrative)*. TCAM hardware lookup target <= 10 us *(illustrative)*, CPU <= 20 % *(illustrative)*.

**Calibration / configuration:** <= 4096 TCAM rules *(illustrative)*, trust-zone VLAN IDs, service-ID/instance allowlists, DoIP logical-address map, `LKG` retry count <= 3 *(illustrative)*, safety allowlist MAC/VLAN tuples fixed at build.

```mermaid
flowchart TD
  subgraph IN["Policy inputs"]
    FR["VLAN tagged ingress frame"]
    SD["SOME-IP-SD or DoIP activation metadata"]
    TBL["HSM signed dual-inverted rule table"]
    ALL["Immutable safety allowlist"]
  end
  subgraph CORE["SWC-NW-FW-POLICY"]
    CRC["Rule CRC and signature check"]
    TCAM["TCAM lookup VLAN MAC service ID logical address"]
    TOK["Token-bucket consultation"]
    SAFE["Safety allowlist override"]
    DEC["Allow or deny decision"]
    DEM["Dem DFC and SEv report"]
  end
  subgraph OUT["Outputs"]
    FWD["Forward to trusted VLAN and CGW"]
    DRP["Drop frame and mirror"]
    FC["Fail-closed external ingress"]
  end
  FR --> CRC
  SD --> CRC
  TBL --> CRC
  CRC --> TCAM
  ALL --> SAFE
  TCAM --> TOK
  TOK --> DEC
  SAFE --> DEC
  DEC -->|"Allow"| FWD
  DEC -->|"Deny"| DRP
  CRC -->|"CRC or signature mismatch"| FC
  DEC --> DEM
  FC --> DEM
```

```mermaid
flowchart TD
  START["Ingress frame or policy health event"]
  HLT{"Rule engine watchdog and HSM health OK"}
  CRC{"Dual-inverted policy CRC valid"}
  ALLOW{"Tuple matches immutable safety allowlist"}
  RULE{"Explicit allowlist rule match and token available"}
  FWD["Forward frame"]
  LKG["Load last-known-good signed policy"]
  FC["Fail closed external and consumer ingress safety allowlist retained"]
  DRP["Drop frame emit SEv and optional Dem DFC"]
  START --> HLT
  HLT -->|"No"| FC
  HLT -->|"Yes"| CRC
  CRC -->|"No"| LKG
  LKG --> ALLOW
  CRC -->|"Yes"| ALLOW
  ALLOW -->|"Yes"| FWD
  ALLOW -->|"No"| RULE
  RULE -->|"Yes"| FWD
  RULE -->|"No"| DRP
  LKG -->|"LKG CRC also invalid"| FC
```

```mermaid
sequenceDiagram
  participant EXT as "External QM VLAN node"
  participant FW as "SWC-NW-FW-POLICY"
  participant HSM as "HSM and boot verifier"
  participant DEM as "Dem and IdsM"
  participant CGW as "ECU-NW-CGW"
  HSM->>FW: "Verified signed policy table and CRC"
  FW->>FW: "Install dual-inverted rule state and safety allowlist"
  EXT->>FW: "SOME-IP-SD OfferService on unlisted service ID"
  FW->>FW: "TCAM lookup deny by default"
  FW->>DEM: "Report SEv FW_UNLISTED_SERVICE and Dem FW_POLICY_DENY"
  FW--xEXT: "Drop offer and mirror to IDS"
  EXT->>FW: "Allowed ZoneHeartbeat class-A frame"
  FW->>CGW: "Forward via immutable safety allowlist"
  Note over FW,HSM: "Fault injection: corrupt active policy CRC"
  HSM->>FW: "CRC mismatch on 100 ms check"
  FW->>FW: "Load last-known-good signed table preserve safety allowlist"
  FW->>DEM: "Report FW_LKG_TABLE_ACTIVE"
```

```mermaid
stateDiagram-v2
  [*] --> BOOT_DENY
  BOOT_DENY --> ACTIVE: "HSM signature and dual CRC OK"
  BOOT_DENY --> POLICY_FAULT: "No signed table valid"
  ACTIVE --> FILTERING: "Allowlisted frame admitted"
  FILTERING --> ACTIVE: "Decision complete"
  ACTIVE --> RATE_LIMITED: "Token bucket exhausted"
  RATE_LIMITED --> ACTIVE: "Bucket refilled"
  ACTIVE --> LKG_ACTIVE: "Active table CRC mismatch"
  POLICY_FAULT --> LKG_ACTIVE: "Last-known-good table verified"
  LKG_ACTIVE --> ACTIVE: "Signed replacement installed"
  LKG_ACTIVE --> FAIL_CLOSED: "LKG invalid or watchdog expired"
  FAIL_CLOSED --> BOOT_DENY: "Recovery and reinit"
  FAIL_CLOSED --> [*]
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Policy CRC or HSM signature mismatch | Boot + 100 ms CRC task *(illustrative)* | Load LKG; else fail-closed with safety allowlist | `FW_POLICY_CRC`, `FW_LKG_TABLE_ACTIVE` via `0x19` |
| Rule-engine watchdog expiry / TCAM fault | Lockstep monitor + watchdog <= 20 ms *(illustrative)* | Inhibit external ingress, preserve safety allowlist | `FW_RULE_ENGINE_FAULT` |
| Unlisted service / DoIP logical address | TCAM deny | Drop, SEv to IdsM, IDS mirror | `FW_POLICY_DENY` SEv/QSEv; no target DTC |
| Diagnostic policy write without `0x29` | Dcm auth gate | Reject, NRC `0x34` *(illustrative)* | `FW_AUTH_DENIED` SEv |

**SWE.4 MISRA C:2025 / CERT C pattern (policy decision guard):**

```c
/* MISRA C:2025 / CERT C compliant fail-closed rule evaluation */
#include <stdint.h>
#include <stdbool.h>
#include "fw_policy_types.h"

static bool Fw_PolicyCrcValid(const Fw_PolicyTable *tbl)
{
    uint32_t calc;
    if ((tbl == NULL) || (tbl->rule_count > FW_MAX_RULES)) {
        return false;                       /* CERT C ARR30-C: explicit bound */
    }
    calc = Fw_Crc32(tbl->rules, tbl->rule_count * sizeof(Fw_RuleType));
    return (calc == tbl->crc) && (tbl->signature_ok != 0U);
}

Fw_DecisionType Fw_EvaluateIngress(const Fw_PolicyTable *tbl,
                                   const Fw_FrameMeta *frame,
                                   bool token_available)
{
    uint32_t idx;
    if (!Fw_PolicyCrcValid(tbl) || (frame == NULL)) {
        return FW_DECISION_FAIL_CLOSED;     /* never permit-all on fault */
    }
    if (Fw_IsSafetyAllowlistTuple(frame->vlan_id, frame->mac_src) != 0U) {
        return FW_DECISION_ALLOW;           /* immutable heartbeat/time path */
    }
    for (idx = 0U; idx < tbl->rule_count; ++idx) { /* bounded loop, no malloc */
        if (Fw_RuleMatches(&tbl->rules[idx], frame) != 0U) {
            return token_available ? FW_DECISION_ALLOW : FW_DECISION_DROP;
        }
    }
    return FW_DECISION_DROP;                /* deny by default */
}
```

---

### 4.2 `SWC-NW-FW-MACSEC` — MACsec / MKA & SecOC Link Protection

**Role:** AUTOSAR AP R24-11 MACsec/MKA link protection on configured point-to-point Ethernet segments (IEEE 802.1AE-2018, MKA per IEEE 802.1X-2020), plus supervision of SecOC freshness/MAC for CAN FD PDU groups via `ECU-NW-CGW`. **Safety/security:** SEC / ASIL-B support. **Status**: Approved · `**Implements**: REQ-FW-FR-002, REQ-FW-SEC-001, REQ-FW-SEC-003, REQ-FW-IF-001`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Crypto | CAK/CKN from HSM, MKA key derivation, peer port status | Secure Channel (SC/SAN), SAK, XPN counters | IEEE 802.1AE-2018, 802.1X-2020; EtherType `0x88E5`, SecTAG, SCI, ICV |
| Data | Ethernet frames on MACsec-enabled port | Encrypted/integrity-protected or plaintext (unprotected exception) frames | Integrity-only or confidentiality+integrity per signed policy |
| Legacy | CAN FD PDU group freshness/MAC status from CGW | Admission verdict on translated PDU group | AUTOSAR SecOC DataID + freshness counter |
| Status | Channel counters, rekey timer, ICV failure count | MACsec channel state, `Dem` DFC, SEv | Channel statistics readable within <= 100 ms *(illustrative)* |

**Scheduling:** `Runnable_MkaState` 10 ms *(illustrative)*; `Runnable_MacsecRx` event-driven on MAC/PHY interrupt; `Runnable_SecocSupervise` aligned to CGW PDU cycle. Hardware AES-GCM offload target <= 50 us *(illustrative)*.

**Calibration / configuration:** per-port MACsec enable, integrity-only vs confidentiality, XPN enable, MKA hello/rekey timers *(illustrative: 100 ms / 300 s)*, unprotected-traffic allowlist (e.g. gPTP and link discovery where PHY does not protect control frames *(assumption)*), CAK provisioning and key-rotation policy per CSMS.

```mermaid
flowchart LR
  subgraph KEYS["Key and time authorities"]
    HSM["HSM CAK CKN key slots"]
    STB["StbM time base"]
    POL["Signed port policy"]
  end
  subgraph CORE["SWC-NW-FW-MACSEC"]
    MKA["MKA daemon IEEE 802.1X-2020"]
    SC["Secure Channel SCI and SAK install"]
    TX["SecTAG EtherType 0x88E5 and ICV TX"]
    RX["ICV SCI XPN replay check RX"]
    SEC["SecOC CAN FD group supervisor"]
    STAT["Channel counters and SEv"]
  end
  subgraph LINK["External link peers"]
    PHY["MACsec capable T1 PHY peer"]
    CGW["ECU-NW-CGW SecOC groups"]
    IDS["SWC-NW-FW-IDSM"]
  end
  HSM --> MKA
  POL --> MKA
  STB --> MKA
  MKA --> SC
  SC --> TX
  SC --> RX
  TX --> PHY
  PHY --> RX
  RX --> STAT
  CGW --> SEC
  SEC --> STAT
  STAT --> IDS
```

```mermaid
flowchart TD
  START["Link up or MKA timer expiry"]
  PORT{"Port MACsec enabled in signed policy"}
  CAK{"CAK and CKN available from HSM"}
  MKA{"MKA peer liveness and SAK negotiated"}
  ICV{"SecTAG SCI XPN and ICV valid"}
  UNAUTH{"Frame in unprotected exception allowlist"}
  FWD["Forward plaintext or protected frame"]
  DROP["Drop frame emit ICV failure SEv"]
  HOLD["Hold port in authorization pending state"]
  START --> PORT
  PORT -->|"No"| FWD
  PORT -->|"Yes"| CAK
  CAK -->|"No"| HOLD
  CAK -->|"Yes"| MKA
  MKA -->|"No"| HOLD
  MKA -->|"Yes"| ICV
  ICV -->|"Yes"| FWD
  ICV -->|"No"| UNAUTH
  UNAUTH -->|"Yes"| FWD
  UNAUTH -->|"No"| DROP
```

```mermaid
sequenceDiagram
  participant HSM as "HSM key store"
  participant MKA as "MKA daemon"
  participant PHY as "Peer MACsec PHY"
  participant RX as "SWC-NW-FW-MACSEC RX"
  participant IDS as "SWC-NW-FW-IDSM"
  HSM->>MKA: "Provide CAK and CKN for link"
  MKA->>PHY: "MKA Hello and SAK negotiation"
  PHY->>MKA: "Peer liveness and SAK confirmed"
  MKA->>RX: "Install SCI SAK and XPN base"
  PHY->>RX: "SecTAG 0x88E5 frame with ICV"
  RX->>RX: "Verify SCI XPN and AES-GCM ICV"
  RX->>PHY: "Forward authenticated frame to trusted VLAN"
  Note over PHY,IDS: "Fault injection: tampered ICV and replayed XPN"
  PHY->>RX: "Frame with corrupted ICV"
  RX--xPHY: "Drop frame"
  RX->>IDS: "SEv FW_MACSEC_ICV_FAIL with SCI and XPN context"
```

```mermaid
stateDiagram-v2
  [*] --> LINK_DOWN
  LINK_DOWN --> AUTH_PENDING: "Link up and port policy enables MACsec"
  AUTH_PENDING --> SECURED: "MKA SAK installed and SCI valid"
  AUTH_PENDING --> FAIL_CLOSED: "MKA timeout or missing CAK"
  SECURED --> REKEYING: "Rekey timer or peer liveness change"
  REKEYING --> SECURED: "New SAK confirmed without class-A loss"
  REKEYING --> FAIL_CLOSED: "Rekey failed"
  SECURED --> ICV_ALARM: "Repeated ICV or XPN violations"
  ICV_ALARM --> SECURED: "Peer requalified and SEv reported"
  FAIL_CLOSED --> AUTH_PENDING: "Key restored and reinit"
  FAIL_CLOSED --> [*]
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| MKA SAK negotiation timeout | MKA liveness timer *(illustrative: 250 ms)* | Hold port authorization pending; drop unauthenticated traffic except allowlist | `FW_MACSEC_CHANNEL_FAULT` |
| ICV mismatch / SCI mismatch / XPN replay | Hardware AES-GCM check | Drop frame, SEv/QSEv, mirror capture | `FW_MACSEC_ICV_FAIL`, `0x22` DID channel counters |
| CAK compromise suspected | CSMS key-rotation trigger or IDS correlation | Revoke SCI, rekey via HSM, fail-closed link | Security event log; no fabricated target DTC |
| SecOC MAC failure on CAN FD group | SecOC verification at CGW/ZCU | Discard translated PDU group, safe default | `FW_SECOC_AUTH_FAIL` SEv |

---

### 4.3 `SWC-NW-FW-IDSM` — Security Sensor Qualification & IDS Mirror

**Role:** AUTOSAR AP R24-11 Intrusion Detection System Manager (`IdsM`) receiving SEv from firewall, MACsec, CGW and host security sensors; applying a config-driven Filter Chain to produce QSEv; persisting to Security Event Memory (Sem) and reporting to `IdsR` over the IDS protocol with `StbM` timestamps. **Safety/security:** SEC / QM, FFI-isolated from ASIL policy path. **Status**: Approved · `**Implements**: REQ-FW-FR-003, REQ-FW-FR-004, REQ-FW-SEC-004, REQ-FW-DIAG-004`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Sensors | SEv from Firewall, MACsec, SecOC, DoIP auth gate, `ara::com` applications | Context data (event type, suspicious data, VLAN/SCI, `StbM` time) | AUTOSAR AP IdsM Security Extract configuration |
| Qualification | SEv + Filter Chain rules + severity map | QSEv to Sem and `IdsR` | Signed event context data; crypto signing via `ara::crypto` |
| Mirror | Selected VLAN/RX port frames | Copy to IDS mirror output | Pass-through copy only, never inline blocking |

**Scheduling:** `Runnable_IdsmSevDispatch` event-driven on SEv queue; `Runnable_IdsmSemFlush` 1000 ms *(illustrative)*; `Runnable_IdsmBackoff` on `IdsR` unreachable. Queue depth <= 2048 SEv *(illustrative)*, CPU <= 8 % *(illustrative)*.

**Calibration / configuration:** Security Extract (which SEv are handled, filter-chain thresholds), QSEv severity thresholds, Sem capacity, `IdsR` endpoint/TLS settings, mirror VLAN selection, overflow shedding order (lowest severity first).

```mermaid
flowchart TD
  subgraph SENS["Security sensors"]
    FWPOL["SWC-NW-FW-POLICY SEv"]
    FWMAC["SWC-NW-FW-MACSEC SEv"]
    CGWE["ECU-NW-CGW and DoIP SEv"]
    HOST["AP host and HSM SEv"]
  end
  subgraph CORE["SWC-NW-FW-IDSM"]
    Q["Bounded SEv queue"]
    FC["Filter Chain and qualification"]
    SIGN["ara-crypto event signing"]
    SEM["Security Event Memory Sem"]
    REP["IdsR reporter over TCP-IP IDS"]
    OVF["Severity based overflow shed"]
  end
  subgraph OUT["Analysis outputs"]
    BACK["Back-end SOC and CSMS"]
    MIR["IDS mirror port capture"]
  end
  FWPOL --> Q
  FWMAC --> Q
  CGWE --> Q
  HOST --> Q
  Q --> FC
  FC --> SIGN
  SIGN --> SEM
  SIGN --> REP
  Q -->|"Queue full"| OVF
  OVF --> SEM
  REP --> BACK
  FWMAC -->|"Selected frames copy"| MIR
```

```mermaid
flowchart TD
  START["SEv received with context data"]
  EX{"Event listed in Security Extract"}
  RATE{"Sensor rate within filter threshold"}
  QUAL{"Filter Chain qualifies as QSEv"}
  SEM{"Sem capacity available"}
  REP{"IdsR reachable"}
  DROP["Discard or shed lowest severity QSEv"]
  PERSIST["Sign and persist QSEv to Sem"]
  SEND["Transmit QSEv to IdsR"]
  DEFER["Buffer with bounded backoff and deduplication"]
  START --> EX
  EX -->|"No"| DROP
  EX -->|"Yes"| RATE
  RATE -->|"No"| DROP
  RATE -->|"Yes"| QUAL
  QUAL -->|"No"| DROP
  QUAL -->|"Yes"| SEM
  SEM -->|"No"| DROP
  SEM -->|"Yes"| PERSIST
  PERSIST --> REP
  REP -->|"Yes"| SEND
  REP -->|"No"| DEFER
```

```mermaid
sequenceDiagram
  participant MAC as "SWC-NW-FW-MACSEC"
  participant IDSM as "SWC-NW-FW-IDSM"
  participant STB as "StbM time base"
  participant SEM as "Sem"
  participant IDSR as "IdsR back end"
  MAC->>IDSM: "Report SEv FW_MACSEC_ICV_FAIL with SCI and XPN"
  IDSM->>STB: "Read StbM qualified time"
  STB-->>IDSM: "Sync status and timestamp"
  IDSM->>IDSM: "Apply Filter Chain and sign context"
  IDSM->>SEM: "Persist QSEv"
  IDSM->>IDSR: "Transmit QSEv over IDS protocol"
  IDSR-->>IDSM: "Acknowledgement"
  Note over IDSM,IDSR: "Back-end unreachable"
  IDSM->>IDSM: "Bounded backoff and deduplication Sem retains QSEv"
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> COLLECTING: "Security Extract and filter chains loaded"
  COLLECTING --> QUALIFYING: "SEv within threshold"
  QUALIFYING --> COLLECTING: "QSEv signed and persisted"
  COLLECTING --> SHEDDING: "Queue or Sem near capacity"
  SHEDDING --> COLLECTING: "Lowest severity shed and high severity retained"
  QUALIFYING --> BACKOFF: "IdsR unreachable"
  BACKOFF --> QUALIFYING: "IdsR reachable and buffer within bound"
  COLLECTING --> DEGRADED: "StbM sync invalid"
  DEGRADED --> COLLECTING: "Sync restored and local time flagged"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| SEv queue or Sem overflow | High-watermark monitor | Shed lowest-severity events; retain auth/MACsec critical QSEv | `FW_IDSM_OVERFLOW` SEv, `0x22` QSEv counter DID |
| `IdsR` unreachable | TCP/IDS protocol timeout *(illustrative)* | Bounded local buffering with deduplication; no block on ingress path | `FW_IDSR_LINK_LOST` QSEv |
| Invalid `StbM` sync status | `syncStatus` flag from `ECU-NW-TSYNC` | Timestamp with local clock and mark unsynchronised; forensic caveat | `FW_IDSM_TIME_INVALID` QSEv |

---

### 4.4 `SWC-NW-FW-RATELIM` — Token-Bucket Admission & Safety Allowlist Guard

**Role:** Enforces per-source token buckets on DoIP activation, UDP discovery, SOME/IP-SD offers and external ingress floods while guaranteeing that hardcoded safety allowlist traffic is never throttled by QM traffic. **Safety/security:** ASIL-B / SEC. **Status**: Approved · `**Implements**: REQ-FW-PERF-003, REQ-FW-SEC-004, REQ-FW-SF-002`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Counters | Per-VLAN/per-MAC/per-logical-address frame arrivals, `0x0005` activation rate, SD offer rate | Token-bucket verdict, bucket-consumed counters | Deterministic fixed-point token accounting, no dynamic allocation |
| Priority | Safety allowlist classification from `SWC-NW-FW-POLICY` | Exempt / shape / drop decision | Dual-inverted classification state |
| Reporting | Drop counter, shaped-frame counter | SEv to IdsM, optional Dem DFC | Bounded SEv rate to prevent log flood |

**Scheduling:** `Runnable_TokenRefill` 1 ms *(illustrative)*; `Runnable_TokenConsume` event-driven; WCET <= 20 us per frame *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["Traffic classification"]
    EXT["External and consumer ingress"]
    ACT["DoIP 0x0005 activation and UDP discovery"]
    SD["SOME-IP-SD OfferService burst"]
    SAFE["Safety allowlist heartbeat and time"]
  end
  subgraph CORE["SWC-NW-FW-RATELIM"]
    CLASS["Trust-zone and safety classification"]
    BUCKET["Per-source token bucket"]
    EXEMPT["Immutable safety exemption"]
    VERDICT["Admit shape or drop"]
    SEV["Bounded SEv reporting"]
  end
  EXT --> CLASS
  ACT --> CLASS
  SD --> CLASS
  SAFE --> EXEMPT
  CLASS --> BUCKET
  EXEMPT --> VERDICT
  BUCKET --> VERDICT
  VERDICT --> SEV
```

```mermaid
flowchart TD
  START["Frame admitted by rule engine"]
  SAFE{"Immutable safety allowlist tuple"}
  TOK{"Tokens available for source bucket"}
  RATE{"Drop counter below SEv reporting cap"}
  FWD["Forward without shaping"]
  WAIT["Shape or drop frame"]
  LOG["Emit bounded SEv FW_INGRESS_FLOOD"]
  NOLOG["Increment counter without SEv"]
  START --> SAFE
  SAFE -->|"Yes"| FWD
  SAFE -->|"No"| TOK
  TOK -->|"Yes"| FWD
  TOK -->|"No"| WAIT
  WAIT --> RATE
  RATE -->|"Yes"| LOG
  RATE -->|"No"| NOLOG
```

```mermaid
sequenceDiagram
  participant TEST as "Workshop tester external VLAN"
  participant RL as "SWC-NW-FW-RATELIM"
  participant ZCU as "ZCU-FL heartbeat talker"
  participant IDSM as "SWC-NW-FW-IDSM"
  loop "Burst of 0x0005 activations"
    TEST->>RL: "DoIP routing activation request"
    RL->>RL: "Consume source token"
  end
  RL--xTEST: "Drop excess activations"
  RL->>IDSM: "SEv FW_INGRESS_FLOOD capped at report rate"
  ZCU->>RL: "ZoneHeartbeat class-A frame"
  RL->>ZCU: "Forward via immutable safety exemption"
```

```mermaid
stateDiagram-v2
  [*] --> NORMAL
  NORMAL --> SHAPING: "Burst consumes source tokens"
  SHAPING --> NORMAL: "Token refill within budget"
  SHAPING --> FLOOD_ALARM: "Drop counter exceeds threshold"
  FLOOD_ALARM --> QUARANTINE: "Source bucket suspended for bounded window"
  QUARANTINE --> NORMAL: "Quarantine timer expiry and probe clean"
  NORMAL --> SAFE_EXEMPT: "Safety allowlist frame arrives"
  SAFE_EXEMPT --> NORMAL: "Unthrottled forward complete"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Activation storm / SD offer flood | Token exhaustion + drop counter | Quarantine source, emit bounded SEv, safety allowlist unaffected | `FW_INGRESS_FLOOD` DFC + QSEv |
| Token arithmetic overflow | Fixed-point saturation check | Saturate bucket, default to drop for non-safety traffic | `FW_RATELIM_FAULT` DFC |

---

## 5. Cross-Cutting Failure, DTC and Timing Summary

| Fault class | Detection mechanism | Safe state | DTC / UDS handling |
|---|---|---|---|
| Policy CRC / HSM signature failure | Boot + 100 ms dual-inverted CRC | Load LKG; else fail-closed with safety allowlist | `FW_POLICY_CRC`, `FW_LKG_TABLE_ACTIVE` via `0x19` |
| MACsec ICV / SCI / XPN fault | IEEE 802.1AE hardware check | Drop frame, rekey if persistent | `FW_MACSEC_ICV_FAIL`, `FW_MACSEC_CHANNEL_FAULT` |
| MKA timeout | 802.1X-2020 liveness timer | Hold authorization pending; drop unauthenticated traffic | `FW_MACSEC_CHANNEL_FAULT` |
| External flood / DoIP activation storm | Token buckets + quarantine | Rate-limit/quarantine source; safety allowlist unthrottled | `FW_INGRESS_FLOOD` + bounded QSEv |
| IdsM/Sem overflow or `IdsR` loss | Queue watermark + link timeout | Shed lowest severity; local Sem retention | `FW_IDSM_OVERFLOW`, `FW_IDSR_LINK_LOST` |
| Unauthenticated policy write | Dcm `0x29` gate | Reject NRC `0x34` *(illustrative)*; log SEv | `FW_AUTH_DENIED`; no target-ECU DTC |

Worst-case inline path budget *(illustrative)*: PHY/MAC MACsec <= 25 us + TCAM rule lookup <= 10 us + token bucket <= 20 us + 802.1Qbv gate wait <= 1 ms = **<= 1.06 ms**, inside the <= 10 ms backbone class-A budget and the <= 20 ms supervision FTTI. These are engineering allocations, not measured production values.

---

## Reality Cross-Check

1. **AUTOSAR AP R24-11 provides Firewall and IdsM functional clusters directly.** The R24-11 release overview lists `Specification of Firewall for Adaptive Platform` and `Specification of Intrusion Detection System Manager for Adaptive Platform`; FO `RS_IntrusionDetectionSystem` defines SEv → Filter Chain → QSEv → Sem/IdsR, and AP `EXP_PlatformDesign` §19 confirms IdsM collects and qualifies security events with optional context data. `SWC-NW-FW-POLICY` and `SWC-NW-FW-IDSM` therefore map to standardised clusters rather than bespoke middleware.
2. **MACsec is point-to-point Layer-2 protection with explicit integration prerequisites.** AUTOSAR AP R24-11 `EXP_MACsec` §5–7 confirms MACsec per IEEE 802.1AE-2018 with MKA per IEEE 802.1X-2020, SecTAG, EtherType `0x88E5`, SCI, XPN, ICV, integrity/confidentiality modes and unprotected-traffic configuration, and states that an MKA daemon and stack-vendor/integrator shared responsibility are required; `FO_EXP_SecurityOverview` §4.4.3.4 notes hardware offload requires dedicated MACsec chips. Therefore MACsec does **not** provide automatic end-to-end protection across untrusted bridges, and every backbone hop must terminate or transparently relay protected channels per variant design.
3. **Silicon support exists, but 10GBASE-T1 is not a volume default.** TJA1104/TJA1121 MACsec-capable 100/1000BASE-T1 PHYs appear in public central-compute references, and the BrightLANE Q3244 integrates MACsec for 2.5/5/10GBASE-T1 per IEEE 802.3ch over shielded twisted pair. Public commentary on 802.3ch rollout suggests 2.5GBASE-T1 first with 10GBASE-T1 volume adoption later *(secondary market analysis; assumption)*; `REQ-FW-IF-001` consequently marks multi-gig ports as optional/ADS-grade.
4. **CAN XL is standardised but not a near-term rim replacement.** ISO 11898-1:2024 specifies a CAN XL data field up to 2048 byte and AUTOSAR AP R24-11 carries `CanXlProps` for Ethernet-over-CAN-XL tunneling, but public tool/IP evidence remains evaluation/FPGA-stage, so `REQ-FW-IF-004` retains CAN FD + SecOC on volume rim buses *(assumption)*.
5. **Firewall placement and safety allowlist remain OEM calibration.** Web evidence §6 G7 notes production silicon integrates MACsec PHYs, switch TCAM/ACL, HSM and IDS taps; the choice between a physical inline `ECU-NW-FW` appliance and a virtual partition on `HPC-CENTRAL` is an architecture decision tied to ISO/SAE 21434 TARA and UN R155 CSMS. The hardcoded safety allowlist is an engineering safety mechanism pending OEM HARA/DFA sign-off, not a certified property.
6. **Open calibration gaps.** The 4–9 W / <= 14 W power envelope, <= 50 us inline latency, 100 frames/s token bucket, 2048-entry SEv queue, 4096 TCAM rules, 250 ms MKA timeout, 20 ms fail-closed FTTI and 1.06 ms path budget are *(illustrative)* or *(assumption)* and must be measured on target silicon and vehicle traffic profiles for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`.

---

- **Vehicle-level failure-point handoff (`VLP-019`, `VLP-021`, `VLP-022` (P0-3 / P0-7)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), fail-closed boundary, zone quarantine and isolation of safety-plane queues from SecOC/IDS freshness floods remain to be proven on the vehicle-level traffic matrix *(residual vehicle-level proof item)*.
## References

All sources accessed **2026-12-26**. Standards-body and public-documentation URLs only; local-only toolchain and internal playbooks are referenced in plain code, not linked.

1. AUTOSAR AP R24-11 — Specification of Firewall for Adaptive Platform — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Firewall.pdf> — accessed 2026-12-26.
2. AUTOSAR AP R24-11 — Specification of Intrusion Detection System Manager for Adaptive Platform (Document ID 978) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_IntrusionDetectionSystemManager.pdf> — accessed 2026-12-26.
3. AUTOSAR AP R24-11 — Explanation of MACsec and MKA Protocols implementation and configuration guidelines (Document ID 1067; IEEE 802.1AE-2018, IEEE 802.1X-2020, SecTAG, EtherType `0x88E5`, XPN, SCI, ICV, MKA daemon) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_MACsec.pdf> — accessed 2026-12-26.
4. AUTOSAR AP R24-11 — Adaptive Platform Release Overview (Firewall, IdsM, deterministic TSN, DDS protocols) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf> — accessed 2026-12-26.
5. AUTOSAR AP R24-11 — Explanation of Adaptive Platform Software Architecture (§9.5.2 IdsM, MACsec, `CanXlProps`) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf> — accessed 2026-12-26.
6. AUTOSAR FO R24-11 — Requirements on Intrusion Detection System (§1.3 IdsM Filter Chain, QSEv, Sem, IdsR) — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf> — accessed 2026-12-26.
7. AUTOSAR FO R24-11 — Explanation of Security Overview (§4.4.3.4 MACsec constraints, MKA CAK pre-configuration, hardware offload) — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf> — accessed 2026-12-26.
8. IEEE SA — IEEE Std 802.1AE-2018, MAC Security; IEEE Std 802.1X-2020, Port-Based Network Access Control (MKA) — <https://1.ieee802.org/tsn/> — accessed 2026-12-26.
9. IEEE SA — IEEE Std 802.1DG-2025, TSN Profile for Automotive In-Vehicle Ethernet Communications (published 2025-06-06) — <https://standards.ieee.org/ieee/802.1DG/7480> — accessed 2026-12-26.
10. IEEE SA — IEEE Std 802.3ch-2020 (2.5/5/10GBASE-T1) and 802.3cy-2023 (25GBASE-T1) — <https://standards.ieee.org/beyond-standards/time-sensitive-networking-for-automotive-in-vehicle-communications> — accessed 2026-12-26.
11. ISO — ISO 11898-1:2024, CAN data link layer and physical coding sublayer (CAN XL up to 2048 byte data field) — <https://www.iso.org/standard/86384.html> — accessed 2026-12-26; CiA — CAN XL specification and test plans — <https://www.can-cia.org/can-knowledge/can-xl> — accessed 2026-12-26.
12. ISO — ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26; UNECE — UN Regulation No. 155 — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26.
13. ITU-T — Recommendation X.1381 (2023), Security guidelines for Ethernet-based in-vehicle networks — <https://www.itu.int/rec/T-REC-X.1381-202303-I/en> — accessed 2026-12-26.
14. NXP — Central Compute reference design with TJA1104/TJA1121 MACsec PHYs — <https://www.nxp.com/applications/CENTRAL-COMPUTE?tid=vancentral-compute> — accessed 2026-12-26; Infineon — BrightLANE Q3244 2.5G/5G/10GBASE-T1 PHY with integrated MACsec — <https://www.infineon.com/assets/row/public/documents/10/45/brightlane-q3244-automotive-pb.pdf> — accessed 2026-12-26.
15. ISO — ISO 14229-1:2026, Unified diagnostic services (`0x27` SecurityAccess distinct from `0x29` Authentication) — <https://www.iso.org/standard/87227.html> — accessed 2026-12-26.

---

*End of ECU-NW-FW dossier. Governing local references (plain code, not linked): `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`, `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, `scripts/validate-mermaid.mjs`, `scripts/check_repo.mjs`.*

