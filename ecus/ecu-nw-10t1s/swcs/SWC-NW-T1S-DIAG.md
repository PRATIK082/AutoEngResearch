# SWC-NW-T1S-DIAG

**Parent ECU:** `ECU-NW-10T1S`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-10t1s.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-10t1s.md).

### 6.5 `SWC-NW-T1S-DIAG` — Local Dem/Dcm, UDS Security Gate & Calibration Activation

**ASIL:** ASIL-B *(illustrative)* · **Partition:** AUTOSAR CP R24-11 on `ZCU-*` bridge partition · **Function:** own local Dem DFCs/DIDs/RIDs, enforce `0x29` Authentication / `0x27` SecurityAccess separation, stage and activate signed PLCA/PoDL calibration with LKG rollback, and report QSEv without fabricating target-node DTCs.

#### Block architecture

```mermaid
flowchart LR
    UDS["UDS over DoIP or UDSonIP via ZCU gateway"] --> AUTH["0x29 Authentication and 0x27 SecurityAccess"]
    AUTH --> DCM["Dcm service dispatcher"]
    DCM --> DEM["Dem local DFC and DID readout"]
    DCM --> NVM["NvM A B slot and LKG"]
    NVM --> HSM["HSM signature and anti rollback"]
    HSM --> ACT["Signed calibration activation"]
    DEM --> IDS["IdsM QSEv to ECU NW FW"]
    AUTH -->|"failed"| AUDIT["T1S_AUTH_FAIL and deny write"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["Diag request received"] --> SVC["Read service or write service"]
    SVC -->|"read 0x19 0x22"| LOCAL["Serve only own DFC and DID records"]
    SVC -->|"write 0x2E 0x31 0x14"| AUTH["0x29 Authentication passed or legacy 0x27"]
    AUTH -->|"no"| DENY["Deny and log T1S_AUTH_FAIL QSEv"]
    AUTH -->|"yes"| COND["Standstill and session conditions met"]
    COND -->|"no"| DENY
    COND -->|"yes"| VERIFY["HSM signature and anti rollback check"]
    VERIFY -->|"no"| ROLL["Activate LKG and report T1S_CONFIG_CRC"]
    VERIFY -->|"yes"| STAGE["Stage inactive A B slot and activate at cycle boundary"]
    STAGE --> MON["Monitor new TO and PoDL budget"]
    MON -->|"abort"| ROLL
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant TST as "Authorised diagnostic tester"
    participant GW as "ECU NW DIAG and ZCU gateway"
    participant DIAG as "SWC NW T1S DIAG"
    participant HSM as "HSM"
    TST->>GW: "UDS 0x29 Authentication then 0x2E write PLCA map"
    GW->>DIAG: "Authenticated routing activation and DID write"
    DIAG->>HSM: "Verify signature and anti rollback counter"
    alt Signature or version invalid
        HSM-->>DIAG: "Reject and keep LKG slot"
        DIAG->>GW: "NRC 0x22 and T1S_CONFIG_CRC DFC"
    else Signature valid
        HSM-->>DIAG: "Activation token"
        DIAG->>GW: "Positive response after cycle boundary commit"
        GW->>TST: "0x2E positive response and DFC 0x19 readout"
    end
```

#### State / timing view (diagnostic session and activation)

```mermaid
stateDiagram-v2
    [*] --> DEFAULT_SESSION
    DEFAULT_SESSION --> EXTENDED_SESSION : diagnostic_request
    EXTENDED_SESSION --> AUTH_PENDING : write_or_reset_request
    AUTH_PENDING --> DEFAULT_SESSION : auth_failed
    AUTH_PENDING --> STAGING : auth_29_or_27_ok
    STAGING --> ACTIVATED : hsm_sig_and_conditions_ok
    STAGING --> LKG_ROLLBACK : abort_or_rollback
    ACTIVATED --> DEFAULT_SESSION : cycle_boundary_committed
    LKG_ROLLBACK --> DEFAULT_SESSION : lkg_active
```

| Aspect | Specification |
|---|---|
| Inputs | UDS requests via `ECU-NW-DIAG`/`ZCU-*`, Dem event bitmap, HSM verification result, standstill signal |
| Outputs | Local DFC/DID/RID responses, QSEv mirror, calibration activation/rollback commands |
| Scheduling | Event-driven; activation only at PLCA cycle boundary; LKG rollback <= 5 s *(illustrative)* |
| Calibration | DID `0xF7A0`..`0xF7A5`, RID `0x0318`..`0x0319`, security-level assignment *(all illustrative pending OEM service database)* |
| Failure modes | Auth bypass attempt, unsigned calibration, NvM CRC mismatch, proxy target-DTC fabrication |
| DTC / UDS | `T1S_AUTH_FAIL`, `T1S_CONFIG_CRC`; `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E` |

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC / local event | Condition | Detection owner | Safe state | Regulatory / UDS handling |
|---|---|---|---|---|
| `T1S_PLCA_BEACON_LOSS` | Coordinator BEACON missing beyond calibrated tolerance *(illustrative)* | `SWC-NW-T1S-PLCA` | Bounded handover to allowlisted standby; else fail segment silent | `0x19` local Dem; DID `0xF7A0` *(illustrative)* |
| `T1S_PLCA_COORD_CONFLICT` | Two nodes assert node 0 coordinator role | `SWC-NW-T1S-PLCA` | Suspend conflicting node TO grants; fail segment silent until arbitration | `0x19`; QSEv to `ECU-NW-FW` |
| `T1S_TO_TIMEOUT` / `T1S_STARVATION` | Granted node fails to answer within TO window or repeated starvation limit reached | `SWC-NW-T1S-PLCA` | Withhold affected node signals; request branch eFuse check | `0x19`; DID `0xF7A1`, `0xF7A2` |
| `T1S_BABBLING_NODE` | Frame length or burst exceeds signed PLCA bound | `SWC-NW-T1S-PLCA` + eFuse | Isolate branch via per-node eFuse, keep remaining segment powered where possible | `0x19`; eFuse reset gated by `0x29`/`0x27` |
| `T1S_PODL_OVCURRENT` | PoDL branch current or temperature above signed window | `SWC-NW-T1S-PODL` | Hardware eFuse trip on branch only; parent `ZCU-*` supply preserved | `0x19`; DID `0xF7A3` |
| `T1S_MIXING_SEGMENT_OPEN` | Segment impedance/cycle supervision indicates open or cut | `SWC-NW-T1S-PLCA` | Fail segment silent; no stale rim actuation commands | `0x19`; no FRER claim on mixing segment (`FP-01`) |
| `T1S_FRAME_CRC_ERROR` | 10BASE-T1S MAC/PHY CRC error counter exceeds signed threshold *(illustrative)* | `SWC-NW-T1S-PLCA` / `SWC-NW-T1S-S2S` | Drop affected frame; E2E safe-value substitution | `0x19` |
| `T1S_LOAD_OVERRUN` | Aggregated segment utilisation exceeds <= 40 percent *(illustrative)* | `SWC-NW-T1S-PLCA` | Police non-safety SOME/IP-SD and AVTP traffic; defer non-safety events | `0x19`; cycle-time telemetry |
| `T1S_TIME_UNQUALIFIED` / `T1S_PLCA_CYCLE_OVERRUN` | `StbM` invalid, 802.3da timestamp fault or measured PLCA cycle above bound | `SWC-NW-T1S-TSYNC` | `T1S_SYNC_UNQUALIFIED`; consumers reject PLCA-time-stamped control decisions | `0x19`; DID `0xF7A5` |
| `T1S_S2S_TRANSLATION_FAULT` / `T1S_AVTP_LATE_FRAME` | E2E/SecOC failure, byte-order mismatch or optional AVTP presentation-time miss | `SWC-NW-T1S-S2S` | Safe-value substitution or drop late frame; recompute E2E/SecOC on translate | `0x19`; DID `0xF7A4` |
| `T1S_AUTH_FAIL` | Failed `0x29` Authentication / `0x27` SecurityAccess or unsigned calibration | `SWC-NW-T1S-DIAG` | Deny write/actuation/flash; retain LKG slot | `0x19`; ISO 14229-1:2026 security event |
| `T1S_CONFIG_CRC` | Signed node/TO/PoDL map CRC or dual-inverted enable mismatch | `SWC-NW-T1S-PLCA` / `SWC-NW-T1S-PODL` / `SWC-NW-T1S-DIAG` | Load LKG signed map; fail segment silent if none valid | `0x19`; UN R156 01 series anti-rollback |

Engineering budget *(illustrative)*: BEACON/TO arbitration overhead <= 0.5 ms + PLCA worst-case node opportunities within measured cycle budget <= 30 ms + translation and E2E/SecOC check <= 5 ms + fail-silent status propagation <= 50 ms. **All cycle-time, burst, jitter and PoDL thermal values are calibration gates**: the 2026 IEEE 802.3 PLCA CFI explicitly flags latency/jitter/scalability limits, so control loops faster than the measured bound stay on CAN FD or TSN-scheduled links (`GAP-01`).

---

## Reality Cross-Check

1. **Standards baseline and approval dates verified from primary task-force pages.** [IEEE P802.3cg Task Force home page](https://www.ieee802.org/3/cg/index.html) confirms IEEE Std 802.3cg-2019 was approved by the IEEE-SA Standards Board on **2019-11-07**; [IEEE P802.3da Task Force home page](https://www.ieee802.org/3/da/index.html) confirms IEEE Std 802.3da-2026 was approved on **2026-02-12**, completing the 10 Mb/s Single Pair Multidrop Segments Enhancement. Therefore 10BASE-T1S + PLCA + multidrop enhancements are published standards, not research concepts, and `ECU-NW-10T1S` replaces the 01c assumption that every rim link is point-to-point 100/1000BASE-T1 or CAN FD/LIN (D7 gap `G11`).
2. **Physical envelope and topology are interoperability-tested, not unlimited.** `NET-TOPO-018` in [topology-addenda-2026.md](../../03b-networks/topology-addenda-2026.md) records >= 8 PHYs over >= 25 m trunk with stubs <= 10 cm from the [OPEN Alliance 10BASE-T1S Interoperability Test Suite v1.5](https://opensig.org/wp-content/uploads/2024/03/OA_10BASE-T1S_Interoperability_Test_Suite_v1.5.pdf), and the shared segment requires PLCA (Clause 148) for bounded access rather than CSMA/CD. PoDL PSE class, wire gauge and thermal margin remain programme calibration items *(assumption)*.
3. **PLCA latency/jitter is the governing safety constraint.** The [2026 IEEE 802.3 July PLCA Call For Interest](https://www.ieee802.org/3/cfi/0726_1/CFI_01_0726.pdf) documents that PLCA worst-case access delay, jitter and scalability are too large for tightly bounded control loops; `GAP-01` therefore restricts a single PLCA mixing segment to loops >= 10 ms *(assumption)* and `FP-01` forbids claiming link-level FRER redundancy on a shared mixing segment. Braking, steering, airbag and HV loops remain on G1/G4 islands or CAN FD / TSN scheduled links.
4. **IEEE 1722 S2S is a forward-compatible option, not a series baseline.** The [2026 OEM IEEE Ethernet & IP Automotive Technology Day presentation](https://standards.ieee.org/wp-content/uploads/2026/10/D1_09_Hari-Parmar_OEMs-EE-Architectures-getting-closer-to-adopt-10BASE-T1S-and-IEEE-1722.pdf) documents OEM convergence on 10BASE-T1S and IEEE 1722, but AUTOSAR R24-11 AP `RS_CM_00004`/`RS_CM_00006` are labelled DRAFT and CP `IEEE1722Tp` is CDD-only without RTE (`GAP-16`, `GAP-19`, `FP-07`). `REQ-T1S-FR-002` and `REQ-T1S-IF-003` therefore keep CP Translation SWC + SOME/IP + E2E + SecOC as baseline and gate ACF TSCF/NTSCF carriage on measured conformance.
5. **Shared-medium security cannot rely on per-link MACsec.** Because the 10BASE-T1S segment is half-duplex and shared, endpoint authenticity and freshness are enforced per PDU with AUTOSAR SecOC MAC plus E2E CRC/counter/DataID, and node IDs/services are restricted by a signed allowlist. UDS writes and calibration changes use `0x29` Authentication (preferred) or `0x27` SecurityAccess (legacy) under [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), which keeps the two services distinct; DoIP routing follows [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) with TLS enablement per OEM CSMS/TARA.
6. **Catalogue deviation and governance.** `ECU-NW-10T1S` is a `DERIVED` Wave B addition absent from the 153-entry [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md); it is allocated to the existing `ZCU-*` / edge gateway host as a bridge partition rather than an invented physical ECU. `ECU-NW-CGW` remains the CP/AP S2S authority, `ECU-NW-SW` remains the TSN backbone switch, and `ECU-NW-TSYNC` remains the vehicle time authority.
7. **Open calibration ledger.** Signed node/TO map, coordinator candidate list, BEACON/TO timer, burst count, starvation limit, PoDL class/wattage, cable gauge, eFuse trip threshold, thermal derate table, measured PLCA cycle time and jitter, <= 40 percent load target, <= 30 ms loop budget, <= 50 ms status FTTI, time uncertainty bound, DID `0xF7A0`..`0xF7A5` / RID `0x0318`..`0x0319`, and ASIL-B(D) allocation are *(illustrative)* or *(assumption)* pending OEM HARA/TARA, silicon selection and vehicle HIL measurement. ASIL targets and FFI follow ISO 26262-9:2018 Clause 5.4.9 / Table 1 SEooC caveats; ISO 21448:2022 SOTIF informs false-negative rim-signal detection *(assumption)*; UN R155 [2025/5] and UN R156 01 series (in force 2026-06-04) govern CSMS/SUMS and signed calibration/RXSWIN.
8. **Live web verification limitation.** Two `websearch` calls for 10BASE-T1S/PLCA/PoDL/IEEE 1722 returned HTTP 429 during this session; `ctx_index` URL fetches to `standards.ieee.org` returned HTTP 403. Primary HTML pages at `ieee802.org` and the OPEN Alliance interoperability PDF were retrieved successfully via `ctx_index` fallback; all other primary URLs are carried from the repository's 2026-12-26 web-verified corpus ([missing-ecu-discovery.md](../audits/missing-ecu-discovery.md), [network-topology-gap-analysis.md](../audits/network-topology-gap-analysis.md), [topology-addenda-2026.md](../../03b-networks/topology-addenda-2026.md), [07-zonal-gateways-and-hpc.md](../web-evidence/07-zonal-gateways-and-hpc.md)). Direct clause-level re-verification of IEEE 802.3cg-2019 Clauses 147/148, IEEE 802.3da-2026 and the 2026 PLCA CFI text remains an open evidence gap.

---

## References

All sources accessed **2026-12-26**. Standards-body, consortium and public-documentation URLs only; local-only toolchain and internal playbooks are referenced in plain code, not linked.

1. IEEE 802.3cg Task Force — home page (approval of IEEE Std 802.3cg-2019 on 2019-11-07) — https://www.ieee802.org/3/cg/index.html (accessed 2026-12-26)
2. IEEE 802.3da Task Force — home page (approval of IEEE Std 802.3da-2026 on 2026-02-12, 10 Mb/s Single Pair Multidrop Segments Enhancement) — https://www.ieee802.org/3/da/index.html ; objectives — https://www.ieee802.org/3/da/802d3da_objectives.pdf (accessed 2026-12-26)
3. IEEE SA — IEEE Std 802.3cg-2019, 10 Mb/s Single Pair Ethernet (10BASE-T1S/T1L PHY, PLCA) — https://standards.ieee.org/ieee/802.3cg/7308/ (accessed 2026-12-26)
4. IEEE SA — IEEE Std 802.3da-2026, 10 Mb/s Single Pair Multidrop Segments Enhancement — https://standards.ieee.org/ieee/802.3da/10282/ (accessed 2026-12-26)
5. IEEE 802.3 — July 2026 PLCA Multidrop Latency, Jitter and Scalability Enhancements Call For Interest — https://www.ieee802.org/3/cfi/0726_1/CFI_01_0726.pdf (accessed 2026-12-26)
6. OPEN Alliance — 10BASE-T1S Interoperability Test Suite v1.5 (>= 8 PHYs, >= 25 m trunk, stubs <= 10 cm, PLCA configuration) — https://opensig.org/wp-content/uploads/2024/03/OA_10BASE-T1S_Interoperability_Test_Suite_v1.5.pdf (accessed 2026-12-26)
7. IEEE Ethernet & IP Automotive Technology Day 2026 — OEMs' EE Architectures getting closer to adopt 10BASE-T1S and IEEE 1722 — https://standards.ieee.org/wp-content/uploads/2026/10/D1_09_Hari-Parmar_OEMs-EE-Architectures-getting-closer-to-adopt-10BASE-T1S-and-IEEE-1722.pdf (accessed 2026-12-26)
8. IEEE SA — IEEE Std 1722-2016 (superseded by 1722-2025), AVTP transport for time-sensitive applications — https://ieeexplore.ieee.org/document/7782716 ; https://standards.ieee.org/ieee/1722/5979/ (accessed 2026-12-26)
9. IEEE SA — IEEE Std 802.1AS-2025 (gPTP), IEEE Std 802.1DG-2025 (automotive TSN profile) — https://standards.ieee.org/ieee/802.1AS/11968 ; https://standards.ieee.org/ieee/802.1DG/7480 (accessed 2026-12-26)
10. IEEE SA — IEEE Std 802.3bu (PoDL), IEEE Std 802.3bw-2015 (100BASE-T1), IEEE Std 802.3bp-2016 (1000BASE-T1) automotive Ethernet overview — https://standards.ieee.org/beyond-standards/time-sensitive-networking-for-automotive-in-vehicle-communications (accessed 2026-12-26)
11. AUTOSAR R24-11 — Explanation of Layered Software Architecture (CP Translation Software Component, byte-order note) — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-26)
12. AUTOSAR R24-11 — Requirements on Communication Management (`RS_CM_00004`, `RS_CM_00006` labelled DRAFT) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf (accessed 2026-12-26)
13. AUTOSAR R24-11 — Specification of IEEE1722 Transport Protocol Module (`IEEE1722Tp`, CDD-only limitation, no RTE) — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_IEEE1722TransportLayer.pdf ; FO Requirements on IEEE 1722 — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_IEEE1722.pdf (accessed 2026-12-26)
14. AUTOSAR FO R24-11 — E2E Protocol Specification and CP Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf ; https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
15. AUTOSAR AP R24-11 — Release Overview (current release R26-11 published 2026-12-01) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf (accessed 2026-12-26)
16. ISO — ISO 14229-1:2026, Unified diagnostic services (`0x27` SecurityAccess distinct from `0x29` Authentication) — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
17. ISO — ISO 13400-2:2025, DoIP (routing activation, optional TLS) — https://www.iso.org/standard/87961.html ; ISO 15765-2 UDSonCAN — https://www.iso.org/standard/43640.html (accessed 2026-12-26)
18. ISO — ISO 26262-3:2018, ISO 26262-4:2018, ISO 26262-9:2018 Clause 5.4.9 / Table 1 — https://www.iso.org/standard/68385.html ; https://www.iso.org/standard/68386.html ; https://www.iso.org/standard/68391.html (accessed 2026-12-26)
19. ISO — ISO 21448:2022 (SOTIF) — https://www.iso.org/standard/77490.html ; ISO/SAE 21434:2021 (cybersecurity engineering) — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
20. UNECE — UN Regulation No. 155 [2025/5] (CSMS) — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng (accessed 2026-12-26)
21. UNECE — UN Regulation No. 156 01 series (SUMS, in force 2026-06-04) — https://unece.org/transport/documents/2023/03/standards/un-regulation-no-156-software-updates-and-software-update (accessed 2026-12-26)
22. UNECE — UN Regulation No. 10, EMC — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
23. ISO — ISO 16750-1:2023 and ISO 16750-2:2023 (environmental and electrical loads) — https://www.iso.org/standard/77578.html ; https://www.iso.org/standard/76119.html (accessed 2026-12-26)

---

*End of ECU-NW-10T1S dossier. Governing local references (plain code, not linked): `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`, `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, `scripts/check_repo.mjs`, `scripts/validate-mermaid.mjs`, `scripts/check-forbidden-tokens.mjs`.*
