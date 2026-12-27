# ECU-IF-TEL ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-tel.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-tel.md).

# ECU-IF-TEL — Telematics Control Unit Deep V-Model Dossier (5G / C-V2X / eCall / Wi-Fi)

**Status:** Active derivation (2026-12-26)  
**Branch:** `research/domain-ecu-vmodel-deep-research`  
**Canonical ID:** `ECU-IF-TEL` — Telematics Control Unit  
**Level coverage:** `DOM`, `SYS.1`, `SYS.2`, `HWE`, `SWE.1`, `SWE.2`, `SWE.3`, `SWE.4` with paired `ATP` / `STP` / `ITP` / `UTP`  
**Baseline:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D5 domain specification](../domains/05-infotainment-connectivity-hmi.md) · [G1-G5 gate definitions](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md)  
**Toolchain contract (plain-code references; local-only paths deliberately not linked):** GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard.

---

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

## 2. Use-case catalogue (`UC-TEL-*`)

| Use case ID | Actor / trigger | Primary canonical ID | Supporting IDs | Observable outcome | Trace to requirements |
|---|---|---|---|---|---|
| `UC-TEL-001` | IG_ON / KL30 cold start; UICC present | `ECU-IF-TEL` | `ECU-EN-PWR`, `ECU-NW-CGW` | Verified boot, modem SIM unlock and data PDU session attach; allowlisted services published only after `SEC-TEL-002` gate *(assumption order)* | `FR-TEL-001`, `SEC-TEL-002`, `PERF-TEL-001` |
| `UC-TEL-002` | Back-end telemetry / remote diagnostics request | `ECU-IF-TEL` | `ECU-SY-SEC`, `ECU-SY-SOC` | Mutual TLS 1.3 tunnel with pinned certificate; gPTP-stamped security events forwarded to `ECU-SY-SOC` [R3] | `FR-TEL-002`, `SEC-TEL-001`, `SEC-TEL-004` |
| `UC-TEL-003` | SRS crash signal or manual SOS press | `ECU-IF-TEL` | `ECU-IF-ECL`, `ECU-CH-SRS`, `ECU-NW-CGW` | UN R144 Annex 12 Table 11 MSD transmitted with 10 element fields and bidirectional voice; visual fault indication if unavailable [R4] | `FR-TEL-003`, `SAF-TEL-001`, `ENV-TEL-002` |
| `UC-TEL-004` | Cellular cell reselection / out-of-coverage while C-V2X active | `ECU-IF-TEL` | `ECU-AD-V2X` | PC5 radio resource authorisation checked against serving cell or ME/UICC provisioning; no transmission if not authorised; IMS emergency call preempts PC5 [R1] | `FR-TEL-004`, `PERF-TEL-002`, `IF-TEL-004` |
| `UC-TEL-005` | NR PC5 unicast link establishment with a peer UE | `ECU-IF-TEL` | `ECU-AD-V2X`, `ECU-SY-PKI` | Long-term credentials -> `KNRP` -> `KNRP-sess` -> `NRPIK`/`NRPEK`; REQUIRED policy rejects NULL algorithms and replay [R2] | `FR-TEL-005`, `SEC-TEL-002`, `IF-TEL-005` |
| `UC-TEL-006` | Cabin Wi-Fi hotspot or phone projection session | `ECU-IF-TEL` | `ECU-IF-WIFI`, `ECU-NW-FW` | Guest VLAN with WPA3 and no route to the safety bus; anomalous SOME/IP offers quarantined [R3] | `FR-TEL-006`, `SEC-TEL-003`, `VAR-TEL-003` |
| `UC-TEL-007` | Authenticated OTA campaign for modem or telematics SWC | `ECU-IF-TEL` | `ECU-SY-UCM`, `ECU-SY-HSM`, `ECU-SY-OTA` | Signed A/B slot staging only in `PARK`, RXSWIN recorded, rollback on failed verified boot [R7][R8] | `SEC-TEL-005`, `DIAG-TEL-004`, `VAR-TEL-004` |
| `UC-TEL-008` | Tester diagnostic, eCall self-test or forensic retrieval | `ECU-IF-TEL` | `ECU-NW-DIAG`, `ECU-SY-DEM` | UDS ISO 14229-1 over DoIP ISO 13400-2 (or SOVD over HTTPS/TLS), `0x29` authentication, DTC/DID/RID readback, `0x85` never masks safety events [R3][R6] | `DIAG-TEL-001`, `DIAG-TEL-002`, `DIAG-TEL-003` |

---

## 3. Mandatory requirement catalogue (all 8 types, 37 rows)

All engineering numbers not quoted from a cited primary standard are marked *(illustrative)* or *(assumption)*. Reference tags `[R1]`–`[R8]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

### 3.1 Functional requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `FR-TEL-001` | On KL30 wake, `ECU-IF-TEL` shall boot the modem stack, verify HSM/eUICC presence, register on at least one authorised PLMN and publish only allowlisted SOME/IP services | `UC-TEL-001`; catalogue `SHARED` placement; [R1] registration logic | ATP boot matrix across the three variants with service-offer audit | `ECU-IF-TEL`, `ECU-NW-CGW` |
| `FR-TEL-002` | The unit shall establish a mutually authenticated TLS 1.3 tunnel to the back-end, relay telemetry/DID requests and quarantine unauthenticated payloads | `UC-TEL-002`; UN R155 back-end threat controls [R3]; ISO/SAE 21434 Clause 15 TARA [R5] | STP invalid-certificate, downgrade and replay penetration test | `ECU-IF-TEL`, `ECU-SY-SEC` |
| `FR-TEL-003` | On automatic SRS trigger or manual SOS press, the unit shall transmit the UN R144 Annex 12 Table 11 MSD (10 element fields) and establish bidirectional audio, with a visual fault indication if unavailable | UN R144 Parts Ia/Ib/II/III and Annex 12 Table 11 [R4]; D5 `FR-IF-003` | ATP network-simulator MSD field check plus post-impact sled functional check [R4] | `ECU-IF-TEL`, `ECU-IF-ECL`, `ECU-IF-IC` |
| `FR-TEL-004` | The unit shall authorise PC5 LTE/NR and Uu V2X radio resources from serving-cell SIB or ME/UICC provisioning, expose path quality to `ECU-AD-V2X`, and suppress PC5 transmission when unauthorised | 3GPP TS 23.287 clauses 4.1 / 5.1.2 / 5.2.1 [R1]; D5 `IF-IF-004` | STP serving-cell, out-of-coverage and unauthorised-frequency injection | `ECU-IF-TEL`, `ECU-AD-V2X` |
| `FR-TEL-005` | For NR PC5 unicast, the unit shall manage long-term credentials, `KNRP`, `KNRP-sess`, `NRPIK` and `NRPEK` and enforce the provisioned signalling/user-plane security policy | 3GPP TS 33.536 clauses 5.3.2 / 5.3.3.1 [R2] | STP REQUIRED/PREFERRED/NOT NEEDED policy matrix and replay test [R2] | `ECU-IF-TEL`, `ECU-SY-PKI` |
| `FR-TEL-006` | The unit shall isolate cabin Wi-Fi hotspot traffic in a guest VLAN with WPA3 and no route to the safety bus, with cellular/Wi-Fi coexistence arbitration *(assumption)* | `UC-TEL-006`; UN R155 separation and firewall expectations [R3] | STP rogue-AP, VLAN-escape and concurrent-TX coexistence test | `ECU-IF-TEL`, `ECU-IF-WIFI` |

### 3.2 Performance / timing requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `PERF-TEL-001` | Modem PLMN attach and allowlisted SOME/IP-SD service offer shall complete within 3 s *(illustrative)* from KL30 stable power; service takeover after `HPC-CENTRAL` restart within 100-500 ms *(illustrative)* | D5 `PERF-IF-003` baseline *(illustrative)* | STP cold-start and restart timing trace | `ECU-IF-TEL`, `ECU-NW-CGW` |
| `PERF-TEL-002` | SRS-to-eCall trigger recognition shall complete within 50 ms *(illustrative)*; MSD generation and first PSAP data transmission within 10 s *(assumption)* of trigger under network availability; IMS emergency session takes precedence over PC5 V2X [R1] | [R1] clause 5.2.1 IMS priority; numeric budget *(illustrative / assumption)* | STP fault-injection latency campaign and IMS/PC5 contention test | `ECU-IF-TEL`, `ECU-IF-ECL` |
| `PERF-TEL-003` | GNSS position fallback to last-known position with `position_can_be_trusted = false` *(assumption encoding of UN R144 Annex 12 field)* shall occur within 1 s *(illustrative)* of GNSS loss | UN R144 Annex 12 Table 11 "Position can be trusted" [R4] | STP GNSS-denied replay and MSD confidence-bit check | `ECU-IF-TEL`, `ECU-IF-ECL` |
| `PERF-TEL-004` | Security-event log write to `ECU-SY-SOC` shall complete within 500 ms *(illustrative)* and survive abrupt power loss via atomic record commit *(assumption)* | UN R155 forensic data capability [R3] | STP power-cut during log write and log-integrity check | `ECU-IF-TEL`, `ECU-SY-SOC` |

### 3.3 Safety requirements (ISO 26262 / regulatory availability)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `SAF-TEL-001` | Safety Goal `SG-D5-001` *(illustrative ASIL-B)*: mandatory driver warning and emergency-call availability shall not be lost due to telematics relay faults; eCall components shall remain operational after impact [R4] | ISO 26262:2018 HARA/Safety Goal; UN R144 para 7.7 / 35.10 [R4]; D5 `SAF-IF-001` / `SAF-IF-005` | ATP+STP HIL fault-injection campaign and Annex 9 / Annex 11 impact verification [R4] | `ECU-IF-TEL`, `ECU-IF-ECL`, `ECU-IF-IC` |
| `SAF-TEL-002` | `srs_crash`, `sos_trig`, `ecall_state` and `power_mode` signals shall carry CRC, rolling counter and deadline supervision *(illustrative CRC-8 / 4-bit counter)*; invalid frames shall latch a Dem event and hold the defined safe state | ISO 26262 Part 6 E2E practice; D5 `SAF-IF-002` | STP CRC/counter/deadline fault injection on CAN FD and SOME/IP | `ECU-IF-TEL`, `ECU-CH-SRS`, `ECU-EN-PWR` |
| `SAF-TEL-003` | Under low-voltage load shedding, eCall and its backup supply shall be retained last *(assumption order)* and shall sustain 5 min voice + 60 min call-back idle + 5 min voice [R4] | UN R144 para 7.6.1 / 26.7 / 35.9.1 [R4]; D5 `SAF-IF-005` | STP supply dip, shed-sequence trace and backup-power hold-up test [R4] | `ECU-IF-TEL`, `ECU-IF-ECL`, `ECU-EN-PWR` |
| `SAF-TEL-004` | Freedom from interference shall be demonstrated between QM hotspot/media traffic and the ASIL-B *(illustrative)* relay/eCall supervision path through budgeted CPU/RAM/Ethernet queues and IOMPU/partition isolation *(illustrative budget)* | ISO 26262:2018 Part 6 Annex D/E FFI; D5 `SAF-IF-004` | STP resource-starvation and DMA/IOMPU violation test | `ECU-IF-TEL`, `ECU-IF-WIFI` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `SEC-TEL-001` | External back-end channels shall use mutual TLS 1.3 with certificate pinning; TARA shall cover IMSI catching, rogue base station, back-end spoofing and data breach [R3][R5] | UN R155 Annex 5 Part A 4.3.1 / Part C M1-M5 [R3]; ISO/SAE 21434 Clause 15 [R5]; D5 `SEC-IF-001` | STP rogue-base-station and invalid-certificate penetration test | `ECU-IF-TEL`, `ECU-SY-SOC` |
| `SEC-TEL-002` | PC5 unicast long-term credentials, `KNRP`, `KNRP-sess`, `NRPIK` and `NRPEK` shall reside in HSM/secure element with non-extractable key handles; REQUIRED policy shall reject NULL integrity/confidentiality and replayed PDCP COUNT [R2] | 3GPP TS 33.536 clause 5.3.2 / 5.3.3.1 [R2]; UN R155 key-storage mitigation [R3] | STP HSM tamper, NULL-algorithm downgrade and COUNT-replay test [R2] | `ECU-IF-TEL`, `ECU-SY-PKI` |
| `SEC-TEL-003` | Backbone traffic shall be MACsec protected with VLAN separation; SOME/IP-SD offers and back-end tunnels shall be restricted to a firewall allowlist enforced with `ECU-SY-SEC` | D5 `SEC-IF-002`; UN R155 [R3] | STP rogue SOME/IP-SD injection and MACsec key-rollover test | `ECU-IF-TEL`, `ECU-SY-SEC` |
| `SEC-TEL-004` | Diagnostic writes shall require `0x29` authentication; security events shall be gPTP-stamped and forwarded for continual CSMS monitoring and forensic analysis | UN R155 para 7.2.2.4 / 7.3.7 [R3]; AUTOSAR AP DM authorization [R6] | STP unauthorised `0x2E` rejection and audit-log integrity test | `ECU-IF-TEL`, `ECU-SY-DEM`, `ECU-SY-SOC` |
| `SEC-TEL-005` | Modem/telematics A/B software images shall be authenticated by UCM with RXSWIN recording, resource check, validation and rollback to a known functional state | AUTOSAR AP UCM [R7]; UN R156 [R8] | STP signed/unsigned package, interrupted flash and rollback test | `ECU-IF-TEL`, `ECU-SY-UCM` |

### 3.5 Diagnostics requirements (UDS / DoIP / SOVD)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `DIAG-TEL-001` | `ECU-IF-TEL` shall expose UDS ISO 14229-1 through a SoftwareCluster diagnostic server sharing DoIP ISO 13400-2 transport, and SOVD over HTTPS/TLS on the AP service tier | AUTOSAR AP SWS Diagnostics [R6]; D5 `DIAG-IF-001` | ITP+STP UDS/DoIP/SOVD conformance and addressing test | `ECU-IF-TEL`, `ECU-NW-DIAG` |
| `DIAG-TEL-002` | DTC memory shall store occurrence/ageing counters and gPTP-stamped snapshots of `power_mode`, `sim_state`, `tel_rssi` and `tls_session_state` *(illustrative snapshot set)* | D5 `DIAG-IF-002`; [R6] | ITP fault-latch, snapshot and ageing test | `ECU-IF-TEL`, `ECU-SY-DEM` |
| `DIAG-TEL-003` | Representative DTCs shall include `U0100`, `U2103`, `B1342`, `B22A1`, `U3000` and `B1291` *(illustrative OEM assignments)*, with DID `F190` VIN, `F195` software version and RXSWIN DID *(illustrative DID allocation)* | D5 `DIAG-IF-003`; UN R156 RXSWIN readability [R8] | STP DTC injection/readback and DID/RID test | `ECU-IF-TEL`, `ECU-SY-DEM` |
| `DIAG-TEL-004` | Routine Control `0x31` (eCall self-test, RF loopback, PC5 credential self-check) shall abort when eCall is active or drive state is unsafe *(assumption)*; `0x85` shall never suppress ASIL-B or UN R144 fault events | D5 `DIAG-IF-004`; [R6] session/security gating | STP routine-abort interlock and `0x85` safety-event retention test | `ECU-IF-TEL`, `ECU-IF-ECL` |

### 3.6 Configuration / variant requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `VAR-TEL-001` | `VAR-CEV-001` shall disable PC5 V2X relay context and dual-band hotspot while retaining 5G/LTE telematics, GNSS and eCall *(assumption)* | D5 `VAR-IF-001` | ATP variant-matrix BOM and service-offer audit | `ECU-IF-TEL`, `ECU-IF-ECL` |
| `VAR-TEL-002` | `VAR-PSUV-001` shall enable NR PC5, Uu unicast, dual-band WPA3 hotspot and full fleet/telemetry service set *(assumption)* | D5 `VAR-IF-002`; [R1][R2] | ATP full-feature functional coverage run | `ECU-IF-TEL`, `ECU-AD-V2X` |
| `VAR-TEL-003` | `VAR-CVAN-001` shall retain Uu fleet telematics and eCall with restricted PC5 profile and service-only Wi-Fi *(assumption)* | D5 `VAR-IF-003` | ATP variant service-allowlist check | `ECU-IF-TEL`, `ECU-SY-SEC` |
| `VAR-TEL-004` | Variant coding shall be written only under authenticated `0x2E` into dual-bank storage and bound to the vehicle RXSWIN record | UN R156 [R8]; [R6] | STP unauthorised-write rejection, power-cut during write and RXSWIN readback | `ECU-IF-TEL`, `ECU-SY-DEM` |

### 3.7 Interface requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `IF-TEL-001` | Vehicle service communication shall use SOME/IP + SOME/IP-SD over `ara::com` events/methods/fields with network byte order; signal-service translation and transport-fault handling shall apply where configured | D5 `IF-IF-001`; AUTOSAR AP R24-11 baseline | ITP SOME/IP-SD, byte-order and transport-fault test | `ECU-IF-TEL`, `ECU-NW-CGW` |
| `IF-TEL-002` | Safety-relevant `srs_crash`, `sos_trig`, `ecall_state`, `power_mode` shall be E2E protected on CAN FD gateway or safety-island I/O; GNSS/V2X position context (`gnss_pos`, `position_can_be_trusted`) shall carry confidence metadata | D5 `IF-IF-002`; [R4] Annex 12 Table 11 | ITP E2E golden vectors and confidence-tag test | `ECU-IF-TEL`, `ECU-CH-SRS`, `ECU-IF-ECL` |
| `IF-TEL-003` | Back-end telemetry and security events shall use TLS 1.3 with mutual X.509 authentication and gPTP timestamps; diagnostic transport shall be DoIP ISO 13400-2 or SOVD over HTTPS/TLS | [R3][R6]; D5 `SEC-IF-001` / `DIAG-IF-001` | ITP TLS handshake capture and gPTP timestamp validation | `ECU-IF-TEL`, `ECU-SY-SOC` |
| `IF-TEL-004` | The unit shall expose `v2x_link_quality`, `cam_relay` context, `pc5_rat_state` and `v2x_service_authorization` to `ECU-AD-V2X` over PC5/Uu path status without originating V2X safety messages | 3GPP TS 23.287 clauses 5.1.2 / 5.2.1 [R1]; D5 `IF-IF-004` | ITP contract check and negative origination test | `ECU-IF-TEL`, `ECU-AD-V2X` |
| `IF-TEL-005` | PC5 unicast signalling shall carry `Key_Est_Info`, `KNRP ID` (32-bit), `KNRP-sess ID` (16-bit) and PDCP MAC/counter; integrity algorithms NIA0 / 128-NIA1 / 128-NIA2 and ciphering NEA0 / 128-NEA1 / 128-NEA2 shall be supported as specified | 3GPP TS 33.536 clauses 5.3.3.1.2.1 / 5.3.3.1.5 [R2] | ITP PC5-S/PC5-RRC/PC5-U conformance vectors [R2] | `ECU-IF-TEL`, `ECU-AD-V2X` |
| `IF-TEL-006` | Physical units and encoding shall be `dBm` for `tel_rssi`, `degC` for `modem_temp`, UTC epoch for MSD `time stamp`, decimal degrees for latitude/longitude, and big-endian multi-byte SOME/IP payloads *(assumption)* | D5 `IF-IF-005`; [R4] Annex 12 Table 11 | ITP signal-unit conformance and golden-vector test | `ECU-IF-TEL` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `ENV-TEL-001` | Radio assemblies shall meet UN R10 EMC type approval and ISO 16750 / LV 124 load-dump and transient immunity | D5 `ENV-IF-001` (repository baseline) | STP EMC chamber and load-dump bench test | `ECU-IF-TEL`, `ECU-IF-ECL` |
| `ENV-TEL-002` | eCall electronic components, connectors and mobile-network antenna shall remain operational after the prescribed impact test and be supported by the backup-power duty cycle | UN R144 para 7.7 / 35.10.1 / 35.9.1 [R4] | STP sled test plus Annex 11 MSD/HMI verification [R4] | `ECU-IF-TEL`, `ECU-IF-ECL` |
| `ENV-TEL-003` | Modem junction temperature limit 105 degC *(illustrative)* and RF PA derate above 90 degC *(illustrative)* shall be enforced by on-die sensors and eFuse coordination | D5 `ENV-IF-003` pattern *(illustrative)* | STP thermal-chamber derate and TX-power ramp test | `ECU-IF-TEL` |
| `ENV-TEL-004` | Quiescent eCall standby below 0.05 W *(assumption)*; cranking below 12 V *(illustrative)* shall shed Wi-Fi hotspot and non-safety telemetry while retaining eCall and cluster safety surfaces *(assumption order)* | D5 `ENV-IF-004`; [R4] power-supply performance | STP quiescent-current and crank-dip shed-sequence test | `ECU-IF-TEL`, `ECU-EN-PWR` |

---

## 4. V-Model chain and paired ATP / STP / ITP / UTP

### 4.1 Eight-level derivation chain (`DOM` -> `SWE.4`)

| Level | Level-chain ID | Work product / design statement | Trace to canonical IDs | Verification gate | Paired test artifact |
|---|---|---|---|---|---|
| `DOM` | `CH-TEL-IF-001` | Domain intent: single controlled external radio/back-end boundary, regulatory eCall availability [R4], CSMS/TARA coverage [R3][R5], OTA integrity [R8], and no D5 authority over propulsion or braking | `ECU-IF-TEL`, `ECU-IF-ECL`, `ECU-AD-V2X` | `**Status**: Approved` DOM review | `ATP-TEL-001` |
| `SYS.1` | `SYS1-TEL-001` | Vehicle-level safety goal `SG-D5-001` *(illustrative ASIL-B)*, UN R144 AECS obligation [R4], UN R155 CSMS and forensic obligation [R3], 3GPP Rel-19 PC5/Uu service boundary [R1] | `ECU-IF-TEL`, `ECU-IF-ECL`, `ECU-IF-IC` | `**Status**: Approved` SYS.1 review + HARA | `ATP-TEL-002` |
| `SYS.2` | `SYS2-TEL-001` | TSR/FTTI allocation, G2+G3+G4 split (`ZCU-FL` radio rim / `HPC-CENTRAL` service tier), E2E crash-signal path, IMS-over-PC5 emergency priority [R1], shed order [R4] | `ECU-IF-TEL`, `ECU-IF-ECL`, `ECU-NW-CGW`, `ECU-SY-SEC` | `**Status**: Approved` SYS.2 review + TARA | `STP-TEL-001` |
| `HWE` | `HWE-TEL-001` | 5G/LTE modem SoC, RF front-end and antennas, GNSS receiver, Wi-Fi/Bluetooth combo die, eUICC/HSM, independent eCall backup supply, power/thermal sensors, crash-survivable connectors [R4] | `ECU-IF-TEL`, `ECU-IF-ECL` | `**Status**: Approved` HWE review | `STP-TEL-002` |
| `SWE.1` | `SWE1-TEL-001` | SSR: E2E CRC/counter/deadline checks, IMS emergency preemption, PC5 authorisation and security policy enforcement, TLS 1.3 pinning, UCM/rollback verification, Dem reporting and gPTP-stamped snapshots | `ECU-IF-TEL`, `ECU-IF-ECL`, `ECU-SY-DEM` | `**Status**: Approved` SWE.1 review | `STP-TEL-003` |
| `SWE.2` | `SWE2-TEL-001` | Three SWC partitions (`SWC-IF-TEL-MODEM`, `SWC-IF-TEL-V2XSEC`, `SWC-IF-TEL-ECLDIAG`), `ara::com` service ports, `ara::diag` DM instance, HSM key-handle interface, runnable scheduling and CPU/RAM budgets *(illustrative)* | `ECU-IF-TEL` (SWCs in §5) | `**Status**: Approved` SWE.2 review | `ITP-TEL-001` |
| `SWE.3` | `SWE3-TEL-001` | Module design: PLMN/PC5 resource arbiter state machine, credential key-hierarchy state machine, MSD builder with 10 Annex 12 fields [R4], UDS session/security gate, error codes and return contracts | `ECU-IF-TEL`, `ECU-IF-ECL` | `**Status**: Approved` SWE.3 review | `UTP-TEL-001` |
| `SWE.4` | `SWE4-TEL-001` | Code-level constructs: static allocation, bounded loops, explicit initialisation, dual-inverted emergency-enable storage, CRC/counter guard before MSD/PC5 transmission, MISRA C:2025 and CERT C compliance | `ECU-IF-TEL`, `ECU-IF-ECL` | `**Status**: Approved` SWE.4 review + static analysis | `UTP-TEL-002` |

### 4.2 Paired ATP / STP / ITP / UTP specification

| Artifact ID | Paired development level | Objective and test basis | Representative cases | Status gate |
|---|---|---|---|---|
| `ATP-TEL-001` | `DOM` | Validate charter, regulatory scope and variant content against `UC-TEL-001`-`UC-TEL-008` | CEV/PSUV/CVAN variant matrix; UN R144 applicability [R4]; no-propulsion-authority check | `**Status**: Approved` |
| `ATP-TEL-002` | `SYS.1` | Validate vehicle-visible eCall MSD content [R4], CSMS threat coverage [R3] and emergency-over-PC5 priority [R1] | 10-field MSD content audit; SOS and SRS trigger matrix; IMS contention scenario | `**Status**: Approved` |
| `STP-TEL-001` | `SYS.2` | Validate G2/G3/G4 allocation, E2E crash path, FFI, shed order and emergency preemption [R1][R4] | CRC/counter/deadline injection; resource starvation; crank dip; IMS/PC5 priority | `**Status**: Approved` |
| `STP-TEL-002` | `HWE` | Validate board-level mechanisms, HSM tamper response and independent eCall backup supply | Sled test + Annex 11 MSD/HMI assessment [R4]; antenna fault; thermal derate; EMC | `**Status**: Approved` |
| `STP-TEL-003` | `SWE.1` | Validate SSR: TLS pinning, PC5 policy REQUIRED/NULL rejection [R2], MACsec allowlist, UCM rollback [R7][R8] | Rogue SOME/IP-SD; invalid cert; COUNT replay; interrupted A/B update | `**Status**: Approved` |
| `ITP-TEL-001` | `SWE.2` | Validate SWC integration over `ara::com`, CAN FD E2E, PC5 key-handle API, DoIP/SOVD and service restart | SOME/IP-SD takeover; E2E golden vectors; `Key_Est_Info` conformance [R2]; DM addressing [R6] | `**Status**: Approved` |
| `UTP-TEL-001` | `SWE.3` | Validate module state machines, resource arbiter, MSD encoding, UDS session/security gate and `KNRP` lifecycle | Counter wrap; policy downgrade; MSD trust-bit fallback; unauthenticated `0x2E` | `**Status**: Approved` |
| `UTP-TEL-002` | `SWE.4` | Validate defensive C/C++ behaviour, dual-inverted emergency enable, static bounds and return codes | Bit-flip injection; short-frame input; HSM error propagation; MISRA/CERT static-analysis clean report | `**Status**: Approved` |

### 4.3 Traceability discipline and domain-SWC reconciliation

Spec Kit supplies `spec.md`, `plan.md` and `tasks.md` scaffolding; `spec-kit-v-model` v0.7.2 supplies the `REQ` -> `ATP` -> `SYS` -> `STP` -> `HAZ` -> `ARCH` -> `ITP` -> `MOD` -> `UTP` chain with bidirectional traceability and `**Status**: Approved` gates. Local-only toolchain directories are referenced as plain code only. The D5 domain derivation names three placeholder SWCs for `ECU-IF-TEL`; this dossier refines them into three concrete, testable SWCs without changing canonical IDs:

| D5 placeholder SWC | Concrete dossier SWC | Relationship |
|---|---|---|
| `SWC-IF-TEL-BACKEND` | `SWC-IF-TEL-V2XSEC` (back-end TLS/PKI duty) + `SWC-IF-TEL-MODEM` (PDU data path) | Back-end tunnel and credential supervision split across modem data plane and central security plane *(assumption refinement)* |
| `SWC-IF-TEL-GNSS` | `SWC-IF-TEL-ECLDIAG` (GNSS position + `position_can_be_trusted`) | GNSS feed consolidated with MSD construction per UN R144 Annex 12 [R4] |
| `SWC-IF-TEL-LINKMON` | `SWC-IF-TEL-MODEM` (RF/PLMN/PC5 link supervision) | Link quality, cell reselection and `v2x_link_quality` reporting consolidated in the radio manager |

### 4.4 Overall ECU operational state machine (Diagram 2 — `stateDiagram-v2`)

Traces `SYS2-TEL-001`, `SWE1-TEL-001` and `FR-TEL-001`..`FR-TEL-006`.

```mermaid
stateDiagram-v2
  state "Boot_Verified" as S0
  state "Attach_Pending" as S1
  state "Active_Service" as S2
  state "Emergency_eCall" as S3
  state "Degraded_Link" as S4
  state "Quarantined" as S5
  state "OTA_Staging" as S6
  state "Safe_Standby" as S7
  [*] --> S0: "KL30 stable"
  S0 --> S1: "HSM and eUICC verified"
  S0 --> S5: "Verified boot failure"
  S1 --> S2: "PLMN registered and TLS pinned"
  S1 --> S4: "Attach retry limit"
  S2 --> S3: "SRS crash or SOS press"
  S4 --> S3: "SRS crash or SOS press"
  S3 --> S3: "Backup power active and MSD retry"
  S3 --> S2: "Call ended and power restored"
  S2 --> S4: "Cellular or GNSS loss"
  S4 --> S2: "Link re-acquired and auth valid"
  S2 --> S5: "TLS pin or policy violation"
  S5 --> S2: "Security reset and re-auth"
  S2 --> S6: "Signed package in PARK"
  S6 --> S2: "Validation ok or rollback ok"
  S6 --> S5: "Signature invalid"
  S2 --> S7: "Shed level high"
  S4 --> S7: "Shed level high"
  S7 --> S3: "SRS crash or SOS press"
  S7 --> S2: "Power restored"
  S5 --> S7: "Isolation confirmed"
```

---

## 5. Per-SWC design

### 5.1 `SWC-IF-TEL-MODEM` — Modem & Radio Resource Manager

**Responsibility:** PLMN attach, PDU session and IMS bearer management, LTE/NR PC5 and Uu radio-resource authorisation, GNSS/RF link supervision, Wi-Fi/cellular coexistence and `v2x_link_quality` publication to `ECU-AD-V2X`. Traces `FR-TEL-001`, `FR-TEL-004`, `PERF-TEL-001`, `IF-TEL-004`, `ENV-TEL-003`.

#### 5.1.1 Block architecture (Diagram 3 — `flowchart`)

```mermaid
flowchart TD
  RF["RF front-end and antenna mux"] --> NAS["NAS and AS attach handler"]
  UICC["eUICC profile store"] --> NAS
  NAS --> PDU["PDU session and IMS bearer manager"]
  SIB["Serving-cell SIB and ME/UICC policy"] --> RES["PC5 and Uu radio resource arbiter"]
  GNSS["GNSS time and position input"] --> RES
  RES --> PC5["PC5 LTE/NR resource gate"]
  RES --> UU["Uu NR/E-UTRA resource gate"]
  PDU --> PRIO["IMS emergency priority arbiter"]
  PC5 --> PRIO
  PRIO --> TX["TX scheduler and RF power derate"]
  PRIO --> PUB["v2x_link_quality and tel_rssi publisher"]
  PUB --> CGW["SOME/IP to ECU-NW-CGW and ECU-AD-V2X"]
  TEMP["Modem and PA temperature sensors"] --> TX
  DEM["Dem event reporter"] --- NAS
  DEM --- RES
  DEM --- TX
```

#### 5.1.2 Decision flowchart — radio authorisation and emergency preemption (Diagram 4 — `flowchart`)

Traces `FR-TEL-004`, `PERF-TEL-002`, `SEC-TEL-001`; implements 3GPP TS 23.287 clause 5.1.2 radio-resource rules [R1] and IMS priority over PC5 [R1].

```mermaid
flowchart TD
  START["Radio resource request"] --> EM["Is IMS emergency session active"]
  EM -- "Yes" --> BLOCK["Block non-emergency PC5 TX"]
  BLOCK --> IMS["Grant IMS emergency Uu bearer"]
  EM -- "No" --> SERV["UE served by NR or E-UTRA cell"]
  SERV -- "Yes" --> SIB["Cell provides V2X radio resources"]
  SIB -- "Yes" --> USECELL["Use cell radio resource description"]
  SIB -- "No" --> NORX["Do not TX on cell carrier"]
  SERV -- "No" --> PROV["Operator-managed or non-operator-managed provision"]
  PROV -- "Provisioned and authorised" --> OUTCOV["Search authorised PLMN then use ME/UICC provision"]
  PROV -- "Missing or unauthorised" --> DENY["Deny PC5 TX and report Dem"]
  USECELL --> POL["Check PC5 security policy with SWC-IF-TEL-V2XSEC"]
  OUTCOV --> POL
  POL -- "REQUIRED and security inactive" --> DENY
  POL -- "Allowed" --> TX["Schedule TX and update v2x_link_quality"]
  IMS --> END["Commit radio state"]
  NORX --> END
  DENY --> END
  TX --> END
```

#### 5.1.3 Interaction sequence — attach, link loss and IMS preemption (Diagram 5 — `sequenceDiagram`)

Traces `UC-TEL-001`, `UC-TEL-004`, `IF-TEL-004`, `PERF-TEL-002`.

```mermaid
sequenceDiagram
  participant PWR as "ECU-EN-PWR"
  participant MOD as "SWC-IF-TEL-MODEM"
  participant UICC as "eUICC and HSM"
  participant RAN as "5G NR or E-UTRA RAN"
  participant V2X as "ECU-AD-V2X"
  participant SEC as "SWC-IF-TEL-V2XSEC"
  participant ECL as "SWC-IF-TEL-ECLDIAG"
  PWR->>MOD: "power_mode = RUN"
  MOD->>UICC: "Request profile and auth vector"
  UICC-->>MOD: "Authenticated profile handle"
  MOD->>RAN: "NAS attach and PDU session establishment"
  RAN-->>MOD: "Registration accepted and radio resource description"
  MOD->>SEC: "Request V2X service authorisation"
  SEC-->>MOD: "Authorised PSIDs and security policy"
  MOD->>V2X: "Publish v2x_link_quality and pc5_rat_state"
  Note over MOD,V2X: "Out-of-coverage: fall back to ME/UICC provisioned PC5 resources only if authorised"
  ECL->>MOD: "Emergency IMS session requested"
  MOD->>V2X: "Suspend non-emergency PC5 transmission"
  Note over MOD,V2X: "3GPP TS 23.287 clause 5.2.1: IMS emergency session takes priority over PC5 V2X"
  MOD->>RAN: "Establish IMS emergency Uu bearer"
  RAN-->>MOD: "Emergency bearer active"
  MOD-->>ECL: "Emergency radio ready"
```

#### 5.1.4 State machine — modem and radio resource states (Diagram 6 — `stateDiagram-v2`)

Traces `SWE3-TEL-001` and `FR-TEL-001` / `FR-TEL-004`.

```mermaid
stateDiagram-v2
  state "SIM_Locked" as M0
  state "PLMN_Selecting" as M1
  state "Attached_Data" as M2
  state "PC5_Active" as M3
  state "IMS_Emergency" as M4
  state "RF_Derate" as M5
  state "No_Service" as M6
  [*] --> M0: "Power valid"
  M0 --> M1: "eUICC authenticated"
  M0 --> M6: "No UICC or PIN blocked"
  M1 --> M2: "PDU session established"
  M1 --> M6: "Attach failed"
  M2 --> M3: "PC5 authorised and policy met"
  M3 --> M2: "PC5 released"
  M2 --> M4: "IMS emergency trigger"
  M3 --> M4: "IMS emergency trigger"
  M4 --> M2: "Emergency ended"
  M2 --> M5: "Junction temperature above derate threshold"
  M3 --> M5: "Junction temperature above derate threshold"
  M5 --> M2: "Temperature recovered"
  M2 --> M6: "Out of coverage"
  M3 --> M6: "Authorisation revoked"
  M6 --> M1: "Coverage or provision recovered"
  M6 --> M4: "SRS crash or SOS press"
```

#### 5.1.5 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Inputs | `power_mode`, `shed_level` (CAN FD E2E), `srs_crash` / `sos_trig` via `SWC-IF-TEL-ECLDIAG`, eUICC auth handle, serving-cell SIB radio-resource description, GNSS time/position, `modem_temp` / `pa_temp`, V2X service authorisation and security policy from `SWC-IF-TEL-V2XSEC`, `v2x_service_authorization` | [R1][R2] + D5 `IF-IF-004` |
| Outputs | `tel_rssi`, `sim_state`, `data_session`, `gnss_pos`, `v2x_link_quality`, `cam_relay` context, `pc5_rat_state`, `ims_emergency_active`, Dem events | D5 §6 `ECU-IF-TEL` signal set + *(assumption)* extensions |
| Scheduling | 10 ms cyclic radio-resource and E2E supervision runnable on `ZCU-FL` CP core *(illustrative)*; 100 ms SOME/IP publication task *(illustrative)*; event-triggered IMS preemption with priority above all non-emergency runnables *(assumption)*; HSM auth handled asynchronously with 200 ms timeout *(illustrative)* | *(illustrative / assumption)* |
| Calibration | PLMN retry count *(illustrative 5)*, attach timer *(illustrative 3 s)*, RSSI hysteresis *(illustrative 3 dB)*, RF derate threshold 90 degC *(illustrative)*, PC5 carrier priority table, Geographical Area provisioning per 3GPP TS 23.287 [R1], GNSS trust-confidence threshold *(assumption)* | [R1] + *(illustrative / assumption)* |
| Failure modes / DTC | No UICC / SIM lock `B22A1` *(illustrative)*; attach failure or out-of-coverage `U2103` *(illustrative)*; missed `power_mode` `U0100` *(illustrative)*; PC5 unauthorised TX attempt -> security event + `U3000` *(illustrative)*; PA overtemperature `B1342` *(illustrative)*; watchdog reset -> `U3000` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative assignments)* |
| UDS handling | `0x19` ReadDTCInformation + `0x22` DID `F190` VIN / `F195` SW version *(illustrative)*; `0x31` RF loopback routine aborts when `ims_emergency_active = true` *(assumption)*; `0x85` cannot clear emergency-related DFCs | [R6] + *(assumption)* |

### 5.2 `SWC-IF-TEL-V2XSEC` — V2X/PC5 & Security Credential Manager

**Responsibility:** PC5 unicast credential/key-hierarchy lifecycle (`KNRP`, `KNRP-sess`, `NRPIK`, `NRPEK`), security-policy decision, back-end mutual TLS 1.3 and MACsec credential supervision, HSM key-handle management, allowlist enforcement and security-event reporting. V2X message origination remains in `ECU-AD-V2X` [R1][R2][R3]. Traces `FR-TEL-002`, `FR-TEL-005`, `SEC-TEL-001`..`SEC-TEL-005`, `IF-TEL-005`.

#### 5.2.1 Block architecture (Diagram 7 — `flowchart`)

```mermaid
flowchart TD
  HSM["HSM and secure element"] --> CRED["Long-term credential store"]
  PKI["ECU-SY-PKI provisioning"] --> CRED
  POL["PC5 security policy PSID and ITS-AID"] --> DEC["Security policy decision engine"]
  CRED --> KDF["KNRP and KNRP-sess derivation"]
  KDF --> UP["NRPIK and NRPEK key handles"]
  UP --> PC5IF["PC5-S PC5-RRC PC5-U protection check"]
  DEC --> PC5IF
  TLS["TLS 1.3 mutual auth and pin store"] --> BACK["Back-end tunnel supervisor"]
  CRED --> TLS
  BACK --> FW["ECU-SY-SEC allowlist and MACsec"]
  PC5IF --> AUDIT["Security event and gPTP logger"]
  BACK --> AUDIT
  FW --> AUDIT
  AUDIT --> SOC["ECU-SY-SOC"]
  AUDIT --> DEM["ECU-SY-DEM"]
```

#### 5.2.2 Decision flowchart — PC5 security policy and credential gate (Diagram 8 — `flowchart`)

Traces `FR-TEL-005`, `SEC-TEL-002`, `IF-TEL-005`; enforces `REQUIRED` / `PREFERRED` / `NOT NEEDED` semantics and NULL-algorithm rejection from 3GPP TS 33.536 clause 5.3.3.1.4.3 [R2].

```mermaid
flowchart TD
  REQ["V2X service or back-end session request"] --> TYPE["Is it PC5 unicast"]
  TYPE -- "No" --> TLS["Verify mutual TLS 1.3 and pinned cert"]
  TLS -- "Invalid" --> REJECT["Reject session and log security event"]
  TLS -- "Valid" --> ALLOW["Publish allowlisted service"]
  TYPE -- "Yes" --> POL["Read provisioned security policy"]
  POL --> REQVAL["Signalling integrity REQUIRED"]
  REQVAL -- "REQUIRED" --> NULLCHK["Non-NULL algorithm and MAC valid"]
  NULLCHK -- "No" --> REJECT
  NULLCHK -- "Yes" --> KEY["KNRP and KNRP-sess available"]
  REQVAL -- "PREFERRED or NOT NEEDED" --> KEY
  KEY -- "No" --> DERIVE["Derive keys via HSM from long-term credentials"]
  KEY -- "Yes" --> REPLAY["PDCP COUNT and replay check"]
  DERIVE --> REPLAY
  REPLAY -- "Replay detected" --> REJECT
  REPLAY -- "Fresh" --> CTX["Install per-link security context"]
  CTX --> ALLOW
  ALLOW --> END["Report to ECU-AD-V2X or ECU-NW-CGW"]
  REJECT --> END
```

#### 5.2.3 Interaction sequence — PC5 unicast security establishment (Diagram 9 — `sequenceDiagram`)

Traces `UC-TEL-005`, `SEC-TEL-002`, `IF-TEL-005`; mirrors the `Direct Communication Request` / `Direct Auth and Key Establish` / `Direct Security Mode Command` flow in 3GPP TS 33.536 clause 5.3.3.1.3.2 [R2].

```mermaid
sequenceDiagram
  participant PEER as "Peer UE over NR PC5"
  participant MOD as "SWC-IF-TEL-MODEM"
  participant SEC as "SWC-IF-TEL-V2XSEC"
  participant HSM as "HSM and credential store"
  participant SOC as "ECU-SY-SOC"
  MOD->>SEC: "V2X service request with PSID and policy"
  SEC->>HSM: "Request long-term credential handle"
  HSM-->>SEC: "Non-extractable credential handle"
  MOD->>PEER: "Direct Communication Request with Key_Est_Info"
  PEER->>MOD: "Direct Auth and Key Establish with Key_Est_Info"
  MOD->>SEC: "Authenticate and derive KNRP"
  SEC->>HSM: "Derive KNRP then KNRP-sess then NRPIK and NRPEK"
  HSM-->>SEC: "Key handles and KNRP ID 32-bit"
  PEER->>MOD: "Direct Security Mode Command with KNRP ID MSB"
  MOD->>PEER: "Direct Security Mode Complete with KNRP ID LSB"
  Note over MOD,PEER: "REQUIRED policy rejects NULL integrity and replayed PDCP COUNT"
  MOD->>PEER: "Protected PC5-S, PC5-RRC and PC5-U traffic"
  SEC->>SOC: "gPTP-stamped credential and policy event"
```

#### 5.2.4 State machine — credential and security-context states (Diagram 10 — `stateDiagram-v2`)

Traces `SWE3-TEL-001` and 3GPP TS 33.536 clause 5.3.3.1.2.2 security states [R2].

```mermaid
stateDiagram-v2
  state "Provisioned_Security" as C0
  state "Partial_Security" as C1
  state "Full_Security" as C2
  state "Policy_Reject" as C3
  state "Credential_Revoked" as C4
  state "BackEnd_TLS_Active" as C5
  [*] --> C0: "Long-term credentials loaded"
  C0 --> C1: "KNRP derived and retained"
  C1 --> C2: "KNRP-sess NRPIK NRPEK installed"
  C2 --> C1: "Unicast link released and keys deleted"
  C0 --> C3: "NULL algorithm under REQUIRED policy"
  C1 --> C3: "Replay or MAC failure"
  C3 --> C1: "Security reset and re-auth"
  C0 --> C4: "Revocation list or PKI expiry"
  C4 --> C0: "New credential provisioned"
  C0 --> C5: "Mutual TLS 1.3 pinned tunnel established"
  C5 --> C3: "Certificate pin mismatch"
  C2 --> C0: "Rekey complete"
```

#### 5.2.5 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Inputs | Long-term credentials and HSM handles, PKI provisioning / revocation, PC5 security policy per PSID/ITS-AID and Geographical Area, `Key_Est_Info`, `KNRP ID` / `KNRP-sess ID`, PDCP MAC/COUNT, back-end certificate chain, gPTP time | [R2][R3] |
| Outputs | `v2x_service_authorization`, per-link key handles (`NRPIK`, `NRPEK`), policy accept/reject verdict, `tls_session_state`, `macsec_key_state`, gPTP-stamped security events | [R2][R3] + D5 `SEC-IF-001` / `SEC-IF-002` |
| Scheduling | Event-driven PC5 security handlers on `HPC-CENTRAL` AP security partition *(assumption)*; TLS session supervision 100 ms cyclic *(illustrative)*; revocation-list refresh 24 h *(illustrative)*; security-event flush 10 ms bounded *(illustrative)* | *(illustrative / assumption)* |
| Calibration | Security policy per PSID/ITS-AID (`REQUIRED` for safety-relevant services *(assumption)*), `KNRP` refresh interval *(illustrative)*, certificate pin set and rotation window *(assumption)*, replay window depth *(illustrative)*, CSMS monitoring thresholds [R3] | [R2][R3] + *(illustrative / assumption)* |
| Failure modes / DTC | Certificate pin mismatch or expired credential -> `U3000` + security event *(illustrative)*; NULL-algorithm downgrade -> policy reject + security event [R2]; HSM fault -> `B1342` *(illustrative)*; back-end auth loss -> `U2103` *(illustrative)*; revoked credential -> `B22A1` *(illustrative)* | [R2][R3] + *(illustrative)* |
| UDS handling | `0x29` SecurityAccess required before `0x2E` coding or `0x31` credential self-test [R6]; `0x22` reads TLS/key-state DID *(illustrative)*; forensic log retrieval gated by `0x29` with ASCII-only audit identifiers | [R3][R6] + *(assumption)* |

### 5.3 `SWC-IF-TEL-ECLDIAG` — eCall / ERA-GLONASS & Diagnostics

**Responsibility:** SRS/manual SOS trigger supervision, UN R144 Annex 12 Table 11 MSD assembly (10 elements), GNSS position/trust supervision and last-known-position fallback, regional eCall/ERA-GLONASS variant routing *(assumption)*, backup-power duty supervision, UDS/DoIP/SOVD diagnostic server, Dem DFC management and OTA/UCM coordination for the telematics SoftwareCluster. Traces `FR-TEL-003`, `SAF-TEL-001`..`SAF-TEL-004`, `ENV-TEL-002`, `DIAG-TEL-001`..`DIAG-TEL-004`, `VAR-TEL-004`, `SEC-TEL-004`, `SEC-TEL-005`.

#### 5.3.1 Block architecture (Diagram 11 — `flowchart`)

```mermaid
flowchart TD
  SRS["E2E protected srs_crash from ECU-CH-SRS"] --> TRIG["Emergency trigger supervisor"]
  SOS["Manual SOS switch"] --> TRIG
  E2E["CRC rolling counter deadline checker"] --> TRIG
  PWR["power_mode shed_level and backup supply"] --> BUP["Backup power and shed monitor"]
  GNSS["GNSS pos time and quality"] --> POS["Position and trust estimator"]
  LAST["Last known position store"] --> POS
  VIN["VIN vehicle type propulsion storage"] --> MSD["MSD builder 10 Annex 12 fields"]
  TRIG --> MSD
  POS --> MSD
  BUP --> MSD
  MSD --> CALL["IMS eCall and MSD transmitter"]
  CALL --> HMI["Visual fault indication via ECU-IF-IC"]
  CALL --> DEM["Dem and DFC manager"]
  DM["UDS DoIP SOVD diagnostic server"] --> SEC["0x29 auth and session gate"]
  SEC --> DM
  DM --> DTC["DTC snapshot and DID RID store"]
  DM --> RID["0x31 eCall self-test and RF loopback"]
  UCM["A/B UCM and RXSWIN supervisor"] --> DM
  DEM --> DTC
```

#### 5.3.2 Decision flowchart — emergency trigger and MSD trust decision (Diagram 12 — `flowchart`)

Traces `UC-TEL-003`, `FR-TEL-003`, `SAF-TEL-002`, `PERF-TEL-003`; implements UN R144 Annex 12 Table 11 MSD field set [R4].

```mermaid
flowchart TD
  START["Emergency event or periodic self-check"] --> E2E["Verify CRC counter and deadline"]
  E2E -- "Invalid" --> DEM["Latch Dem DFC and hold last valid emergency state"]
  E2E -- "Valid" --> SRC["Automatic SRS or manual SOS"]
  SRC --> BUP["Backup supply and shed level sufficient"]
  BUP -- "No" --> FAULT["Visual fault indication and retry on restored supply"]
  BUP -- "Yes" --> GNSS["GNSS fix fresh and quality trusted"]
  GNSS -- "Yes" --> GOOD["Position can be trusted = true and use current lat lon dir"]
  GNSS -- "No" --> LAST["Use last known position and set trust = false"]
  GOOD --> MSD["Build 10 MSD fields per UN R144 Annex 12 Table 11"]
  LAST --> MSD
  MSD --> IMS["Request IMS emergency bearer via SWC-IF-TEL-MODEM"]
  IMS --> PSAP["Transmit MSD and open bidirectional voice"]
  PSAP --> ACK["PSAP acknowledgement"]
  ACK -- "Timeout" --> RETRY["Bounded retry and visual fault if exhausted"]
  ACK -- "Confirmed" --> END["Hold call until hang-up or power loss"]
  RETRY --> END
  FAULT --> END
  DEM --> END
```

#### 5.3.3 Interaction sequence — crash eCall, backup power and diagnostics (Diagram 13 — `sequenceDiagram`)

Traces `UC-TEL-003`, `UC-TEL-008`, `SAF-TEL-003`, `DIAG-TEL-001`, and UN R144 backup-power duty [R4].

```mermaid
sequenceDiagram
  participant SRS as "ECU-CH-SRS"
  participant ECL as "SWC-IF-TEL-ECLDIAG"
  participant MOD as "SWC-IF-TEL-MODEM"
  participant PWR as "ECU-EN-PWR and backup supply"
  participant PSAP as "PSAP over IMS"
  participant DEM as "ECU-SY-DEM and UDS server"
  participant TST as "ECU-NW-DIAG tester"
  SRS->>ECL: "E2E protected srs_crash"
  ECL->>ECL: "Verify CRC counter and deadline"
  ECL->>PWR: "Request emergency supply retention"
  PWR-->>ECL: "Backup supply active and shed held"
  ECL->>ECL: "Build MSD with 10 Annex 12 fields"
  ECL->>MOD: "Request IMS emergency bearer"
  MOD-->>ECL: "Emergency radio ready"
  ECL->>PSAP: "Transmit MSD and establish voice"
  PSAP-->>ECL: "MSD acknowledgement and audio channel"
  Note over ECL,PWR: "UN R144 backup duty: 5 min voice, 60 min call-back idle, 5 min voice"
  ECL->>DEM: "Report eCall event and gPTP-stamped snapshot"
  TST->>DEM: "UDS over DoIP 0x22 DID and 0x19 DTC after 0x29 auth"
  DEM-->>TST: "DTC snapshot RXSWIN and eCall state"
  Note over ECL,DEM: "0x31 eCall self-test and 0x85 are blocked while emergency call is active"
```

#### 5.3.4 State machine — eCall and diagnostic states (Diagram 14 — `stateDiagram-v2`)

Traces `SWE3-TEL-001`, `FR-TEL-003`, `DIAG-TEL-004`.

```mermaid
stateDiagram-v2
  state "Ecall_Idle" as E0
  state "Preempt_Check" as E1
  state "MSD_Build" as E2
  state "Call_Setup" as E3
  state "Voice_Active" as E4
  state "Call_Back_Idle" as E5
  state "Ecall_Fault" as E6
  state "Self_Test_Running" as E7
  [*] --> E0: "Backup supply charged"
  E0 --> E1: "SRS or SOS with valid E2E"
  E0 --> E7: "0x31 routine in safe stationary state"
  E7 --> E0: "Routine complete or aborted"
  E1 --> E2: "Power and radio path available"
  E1 --> E6: "E2E invalid or supply depleted"
  E2 --> E3: "10 MSD fields encoded"
  E3 --> E4: "PSAP MSD ack and voice up"
  E3 --> E6: "Attach or MSD retry exhausted"
  E4 --> E5: "Voice ended but callback window open"
  E5 --> E4: "PSAP callback voice"
  E4 --> E0: "Call released and main power restored"
  E5 --> E0: "Callback window expired"
  E6 --> E0: "Fault cleared after restored supply and self-test"
```

#### 5.3.5 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Inputs | E2E `srs_crash`, manual `sos_trig`, `power_mode`, `shed_level`, backup-supply voltage/state, GNSS lat/lon/direction/time/quality, last-known position store, VIN / vehicle type / propulsion storage type *(illustrative DID set)*, `ims_emergency_active`, UDS request from `ECU-SY-DEM` | [R4] Annex 12 Table 11 + [R6] |
| Outputs | `msd_payload` (10 fields), `ecall_state`, `position_can_be_trusted`, visual fault indication request to `ECU-IF-IC`, Dem DFC/DTC and gPTP-stamped snapshots, RXSWIN readback, `0x31` routine result | [R4][R6][R8] |
| Scheduling | 10 ms E2E trigger supervision *(illustrative)*; event-triggered MSD build with bounded < 50 ms WCET *(illustrative)*; UDS diagnostic server on AP diagnostic partition *(assumption)*; backup-supply monitor 100 ms cyclic *(illustrative)*; eCall tasks pinned to highest ASIL-B *(illustrative)* priority | *(illustrative / assumption)* |
| Calibration | MSD retry count and inter-retry timer *(illustrative 3 attempts / 2 s)*, GNSS freshness threshold *(illustrative 5 s)*, position-trust confidence threshold *(assumption)*, backup-power duty 5 + 60 + 5 min [R4], DTC ageing threshold *(illustrative 40 ignition cycles)*, `0x29` seed/key algorithm and session timeout *(assumption)* | [R4] + *(illustrative / assumption)* |
| Failure modes / DTC | No network / attach failure `U2103` *(illustrative)*; lost `srs_crash` E2E `U0100` *(illustrative)*; internal fault `B1342` *(illustrative)*; GNSS antenna fault `B22A1` *(illustrative)*; backup supply depleted or impact-damaged `B1291` *(illustrative)*; control module internal `U3000` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative assignments)* |
| UDS handling | `0x10` DiagnosticSessionControl, `0x11` ECUReset, `0x14` ClearDiagnosticInformation (safety events protected), `0x19` ReadDTCInformation + snapshot, `0x22` DID incl. `F190` VIN / `F195` SW version / RXSWIN *(illustrative)*, `0x27`/`0x29` authentication, `0x2E` coding, `0x31` eCall self-test, `0x85` never suppresses ASIL-B/UN R144 events; DoIP ISO 13400-2 and SOVD transport | [R3][R6][R8] + D5 `DIAG-IF-001`-`DIAG-IF-004` |

### 5.4 Shared diagnostic and DTC/UDS matrix

| Service / DTC | Pairing SWC | Gate / interlock | Source / marker |
|---|---|---|---|
| `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85`, `0x86` ResponseOnEvent | `SWC-IF-TEL-ECLDIAG` (server) with `MODEM` / `V2XSEC` data providers | `0x29` before `0x2E` and forensic log; `0x31` aborts during eCall *(assumption)*; `0x85` never masks safety events | [R3][R6] |
| `U0100` Lost communication with `ECU-CH-SRS` / `ECU-EN-PWR` | `SWC-IF-TEL-ECLDIAG` / `MODEM` | E2E deadline timeout; snapshot `power_mode` | *(illustrative OEM assignment)* |
| `U2103` Cellular attach / back-end session unavailable | `SWC-IF-TEL-MODEM` / `V2XSEC` | Retry counter exhausted | *(illustrative OEM assignment)* |
| `B1291` eCall backup-supply or antenna fault | `SWC-IF-TEL-ECLDIAG` | UN R144 HMI fault indication [R4] | *(illustrative OEM assignment)* |
| `B1342` ECU internal / HSM fault | All three SWCs | Dem immediate latch and safe state | *(illustrative OEM assignment)* |
| `B22A1` UICC, GNSS or credential invalid | `MODEM` / `ECLDIAG` / `V2XSEC` | Security-event log where credential-related | *(illustrative OEM assignment)* |
| `U3000` Control module internal / policy violation | `V2XSEC` / `MODEM` | Security-event log to `ECU-SY-SOC` | *(illustrative OEM assignment)* |

---

## 6. Open calibration ledger

1. OEM HARA/TARA sign-off on ASIL-B relay supervision versus QM hotspot/media split, measured FTTI and eCall trigger latency *(illustrative today)*.
2. HSM key-handle lifecycle and PC5 security policy per PSID/ITS-AID and Geographical Area, including `REQUIRED` coverage for safety-relevant services [R1][R2].
3. Post-impact component boundary and backup-power chemistry/sizing against UN R144 para 7.6.1 / 35.9.1 duty profile [R4].
4. Regional eCall/ERA-GLONASS variant routing and separate regional type-approval evidence (UN R144 does not cover all regional emergency-call systems) [R4].
5. RF coexistence and EMC margin between 5G NR TX, PC5 sidelink, Wi-Fi hotspot and GNSS receive under UN R10 and ISO 16750 / LV 124 transients.
6. Thermal derate curve, antenna-mux insertion loss and LV power-shed order with `ECU-EN-PWR` and `ECU-IF-ECL` [R4].
7. Diagnostic DID/RID numeric allocation, DTC OEM encoding and `0x29` seed/key algorithm with `ECU-SY-DEM` and `ECU-SY-SEC` [R6].
8. Back-end PKI pin rotation, certificate revocation cadence and security-event retention for continual CSMS monitoring [R3][R5].
9. OTA A/B slot partition size, RXSWIN reporting and rollback proof for modem firmware and telematics SWCs [R7][R8].
10. `v2x_link_quality` / `cam_relay` interface calibration with `ECU-AD-V2X` preserving the D5 no-origination boundary [R1].

---

## Reality Cross-Check

| Claim | Primary-source basis | Limitation / reality gap |
|---|---|---|
| 5G System V2X supports PC5 (LTE/NR) and Uu (E-UTRA/NR) independently for transmission and reception; IMS emergency sessions are prioritised over PC5 V2X; radio-resource authorisation depends on serving-cell SIB or ME/UICC provisioning | [R1] (accessed 2026-12-26) | The dossier's 3 s attach, 50 ms trigger and 10 s MSD budgets are *(illustrative / assumption)*; 3GPP TS 23.287 specifies architecture and authorisation rules, not vehicle-level eCall timing |
| NR PC5 unicast security uses long-term credentials -> 256-bit `KNRP` -> 256-bit `KNRP-sess` -> `NRPIK`/`NRPEK`, with `REQUIRED` / `PREFERRED` / `NOT NEEDED` policies and mandatory NIA0/128-NIA1/128-NIA2 plus NEA0/128-NEA1/128-NEA2 support | [R2] (accessed 2026-12-26) | Exact HSM API, key-handle representation and credential provisioning backend are OEM/Tier-1 specific *(assumption)*; broadcast/groupcast security is provided at the V2X application layer outside 3GPP TS 33.536 |
| UN R144 specifies 10 MSD elements in Annex 12 Table 11, post-impact operational verification (para 7.7 / 35.10), and a backup-power duty of 5 min voice + 60 min call-back idle + 5 min voice (para 7.6.1 / 26.7 / 35.9.1) | [R4] (accessed 2026-12-26) | UN R144 clause 1.2 excludes communication-module/antenna functionality unless expressly prescribed and excludes additional data beyond the MSD; ERA-GLONASS is a separate regional regime and is not certified by UN R144 |
| UN R155 [2025/5] requires CSMS covering development, production and post-production, continual monitoring with forensic data capability, and Annex 5 Part A 4.3.1 back-end threats with Part C M1-M5 mitigations | [R3] (accessed 2026-12-26) | Concrete TARA ratings, pinning policy and SIEM/VSOC integration are not dictated by the regulation and remain to be calibrated |
| ISO/SAE 21434:2021 provides technology-agnostic cybersecurity engineering requirements with Clause 15 TARA methods | [R5] (accessed 2026-12-26) | The standard does not prescribe TLS 1.3, MACsec or HSM implementation choices; those are architectural selections *(assumption)* aligned with the repository baseline |
| AUTOSAR AP R24-11 UDS/DoIP/SOVD diagnostic servers and UCM authenticated A/B update + rollback match the diagnostic/update tier allocated to `HPC-CENTRAL` | [R6][R7] and UN R156 [R8] (accessed 2026-12-26) | The exact SoftwareCluster diagnostic addressing, DID `F190`/`F195` and DTC numeric codes are *(illustrative OEM assignments)*, not standard-mandated values |
| `G2 + G3 + G4` shared placement and three-SWC refinement are consistent with the canonical catalogue and D5 domain derivation | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D5 domain specification](../domains/05-infotainment-connectivity-hmi.md) (2026-12-26) | Physical partition between `ZCU-FL` and `HPC-CENTRAL`, ASIL-B allocation and CPU/RAM budgets are *(illustrative / assumption)* pending OEM HARA, TARA and timing measurement |

---

## References

1. `[R1]` ETSI TS 123 287 V19.1.0 (3GPP TS 23.287 Release 19) — 5G; Architecture enhancements for 5G System (5GS) to support Vehicle-to-Everything (V2X) services (PC5 LTE/NR, Uu, IMS emergency priority, radio-resource authorisation) — https://www.etsi.org/deliver/etsi_ts/123200_123299/123287/19.01.00_60/ts_123287v190100p.pdf — accessed 2026-12-26.
2. `[R2]` ETSI TS 133 536 V19.0.0 (3GPP TS 33.536 Release 19) — LTE; 5G; Security aspects of 3GPP support for advanced Vehicle-to-Everything (V2X) services (PC5 unicast key hierarchy, NIA/NEA algorithms, security policies) — https://www.etsi.org/deliver/etsi_ts/133500_133599/133536/19.00.00_60/ts_133536v190000p.pdf — accessed 2026-12-26.
3. `[R3]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system (CSMS, continual monitoring, forensic data, Annex 5 back-end threats 4.3.1 and mitigations M1-M5) — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng — accessed 2026-12-26.
4. `[R4]` UN Regulation No. 144 — Accident Emergency Call Systems (AECC/AECD/AECS, para 7.6.1 / 26.7 / 35.9.1 backup-power duty, para 7.7 / 35.10 impact resistance, Annex 12 Table 11 MSD) — https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2018/R144e.pdf — accessed 2026-12-26.
5. `[R5]` ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering (Clause 15 threat analysis and risk assessment) — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
6. `[R6]` AUTOSAR Adaptive Platform R24-11 — Specification of Diagnostics (UDS ISO 14229-1, DoIP ISO 13400-2, SOVD, SoftwareCluster diagnostic servers, authorization) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26.
7. `[R7]` AUTOSAR Adaptive Platform R24-11 — Specification of Update and Configuration Management (authenticated A/B update, version reporting, validation, rollback) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
8. `[R8]` UN Regulation No. 156 — Software update and software update management system (RXSWIN, integrity protection, rollback/safe state) — https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-156.en.pdf — accessed 2026-12-26.

