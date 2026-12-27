# ECU-NW-FW Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-fw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-fw.md).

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
