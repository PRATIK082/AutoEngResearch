# SWC-NW-FW-RATELIM

**Parent ECU:** `ECU-NW-FW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-fw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-fw.md).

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
