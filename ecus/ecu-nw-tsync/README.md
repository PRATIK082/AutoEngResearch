# ECU-NW-TSYNC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-tsync.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-tsync.md).

# ECU-NW-TSYNC — Time Sync / gPTP Grandmaster vECU: Per-ECU V-Model Dossier

**Canonical ID:** `ECU-NW-TSYNC` (DERIVED, [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §8, domain D7)  
**Layer:** `01d` living engineering handbook — per-ECU deep dossier  
**Baseline:** [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) · [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) · [SDV V-Model Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Status:** Approved V-Model chain (`DOM` → `SYS.1` → `SYS.2` → `HWE` → `SWE.1`..`SWE.4`)  
**Research date / access date:** 2026-12-26  

---

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Working concept (SYS.1 / SYS.2)

`ECU-NW-TSYNC` is the **vehicle gPTP grandmaster and time-integrity authority** of the SDV backbone. It disciplines a vehicle-wide precision clock from GNSS 1PPS with OCXO/TCXO holdover, transmits **IEEE 802.1AS-2025** `Sync`, `Follow_Up` and `Announce` over the automotive TSN profile (`802.1DG-2025`), distributes an AUTOSAR `StbM` time base and CAN time-sync reference, and — for ADS-grade variants — implements **dual-domain hot standby** per IEEE 802.1ASdm-2024 (consolidated into IEEE 802.1AS-2025 Clause 18) with a secondary domain hosted at `HPC-ADAS`, an interworking function (IWF), `Drift_Tracking` TLV and time-integrity skew rejection. Its governing rule is *invalid time is worse than no time*: on GNSS spoof/plausibility failure, phase/frequency discontinuity or dual-domain skew violation, consumers receive an explicit `syncStatus` invalidation and `HPC-ADAS` rejects time-stamped fusion frames and requests minimal-risk manoeuvre over the independent safety channel ([sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4; [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.5).

Four cooperating software components realise the working concept:

| SWC ID | Name | Primary standards | Safety / security target *(illustrative)* |
|---|---|---|---|
| `SWC-NW-GPTP-GM` | gPTP Primary Grandmaster & Time Transmitter | IEEE 802.1AS-2025, BTCA / external port configuration, 802.1DG-2025 | ASIL-D timebase *(illustrative)* |
| `SWC-NW-GPTP-HSBY` | Dual-Domain Hot Standby, IWF & Skew Rejection | IEEE 802.1ASdm-2024, IEEE 802.1AS-2025 Clause 18, `Drift_Tracking` TLV | ASIL-D *(ADS variant)* |
| `SWC-NW-TSYNC-GNSS` | GNSS 1PPS Plausibility & OCXO/TCXO Holdover | GNSS timing integrity *(assumption)*,IEEE 802.1AS-2025 time integrity | ASIL-D / SEC |
| `SWC-NW-TSYNC-STBM` | StbM Time Base, CAN Reference & Sync Status | AUTOSAR StbM, `TimeBaseIndication`, E2E, Dem/IdsM | ASIL-D *(assumption)* |

Operating principle: on authenticated wake (`UC-TSYNC-001`, traced to `UC-NW-001` and `UC-NW-005`), the GNSS/oscillator module qualifies 1PPS plausibility before disciplining the PHC. `SWC-NW-GPTP-GM` establishes the primary gPTP domain over statically configured ports (ADS variants) or BMCA/BTCA *(volume variants)*, while `SWC-NW-GPTP-HSBY` maintains the secondary hot-standby domain created at `HPC-ADAS`, evaluates domain quality and drift-tracking TLVs, and runs the interworking function that transforms two synchronized times into one application time. `ECU-NW-SW` transits both domains with residence-time correction; `SWC-NW-TSYNC-STBM` publishes `StbM` time, `syncStatus` (synced / holdover / free-running / invalid) and a CAN time-sync reference. On primary GM loss, the IWF selects the secondary domain without BMCA re-election; on dual-domain skew or oscillator holdover expiry, `syncStatus` becomes invalid and ADS fusion rejects stamped frames. Braking, steering, airbag, HV contactor and propulsion inhibition remain on G1/G4 local safety islands.

```mermaid
flowchart LR
  GNSS["GNSS receiver 1PPS and time-of-day"]
  OSC["OCXO TCXO holdover oscillator"]
  GM["ECU-NW-TSYNC primary grandmaster"]
  GM2["HPC-ADAS secondary gPTP domain"]
  SW["ECU-NW-SW dual-domain gPTP transit"]
  STB["AUTOSAR StbM and CAN time reference"]
  HPC["HPC-ADAS fusion and ZCU HPC end stations"]
  SAFE["ECU-SY-SAFE and G1 G4 safety islands"]
  GNSS --> GM
  OSC --> GM
  GM -->|"Primary domain Sync Follow Up Announce"| SW
  GM2 -->|"Secondary domain hot standby"| SW
  SW -->|"Dual domain time and discontinuity flags"| HPC
  GM --> STB
  HSBY["SWC-NW-GPTP-HSBY IWF and skew check"] --> STB
  STB -->|"syncStatus flag"| HPC
  STB -->|"Supervision only"| SAFE
```

Traces `DOM-NW-001`, `SYS1-NW-001`, `UC-NW-005`, `UC-NW-007`, `REQ-NW-PERF-001`, `REQ-NW-IF-004`.

### 1.2 Placement gate decision G1–G5

Placement gates follow [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4 and [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §1. `ECU-NW-TSYNC` resolves to **G3 + G4 (`SHARED`)** on `HPC-CENTRAL` with an independent GNSS/oscillator board boundary and a strict G1 boundary.

| Gate | Criterion | Application to `ECU-NW-TSYNC` |
|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Boundary only.** Time authority enables fusion validity; it does not close brake/steer/HV loops. |
| `G2` | Regional I/O, LIN/CAN FD rim, local power switching | Served by `ZCU-*`; TSYNC provides a CAN time-sync reference only. |
| `G3` | Cross-zone timebase, orchestration, dual-domain arbitration | **Primary.** gPTP grandmaster, hot standby, IWF and `StbM` distribution execute on `HPC-CENTRAL`. |
| `G4` | Safety redundancy / variant portability | **Shared.** Independent GNSS/OCXO, dual-domain hot standby, holdover and explicit `syncStatus` invalidation. |
| `G5` | Legacy certified black-box algorithm | **Boundary only.** Legacy CAN time consumers receive the synchronised reference; no algorithm re-hosting. |

```mermaid
flowchart TD
  START["New timing domain or time consumer"]
  G1{"ASIL-D actuator loop under 20 ms"}
  G2{"Regional rim I-O"}
  G3{"Vehicle wide timebase or dual domain"}
  G4{"Redundancy and holdover required"}
  G5{"Legacy certified black box"}
  EDGE["G1 keep on local safety island"]
  ZONE["G2 allocate to ZCU"]
  TSYNC["G3 plus G4 host at ECU-NW-TSYNC"]
  REF["G5 feed CAN time reference only"]
  START --> G1
  G1 -->|"Yes"| EDGE
  G1 -->|"No"| G2
  G2 -->|"Yes"| ZONE
  G2 -->|"No"| G3
  G3 -->|"Yes"| G4
  G4 -->|"Yes or No"| TSYNC
  G3 -->|"No"| G5
  G5 -->|"Yes"| REF
```

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation | Evidence / status |
|---|---|---|
| Host | `HPC-CENTRAL` time-sync partition plus GNSS receiver and OCXO/TCXO holdover board | Catalogue §8; [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §8 |
| SoC class | HPC partition with PHC/timestamping Ethernet MAC, GNSS 1PPS input, OCXO/TCXO, HSM for time-integrity authentication; redundant supply domain | *(illustrative class)* pending variant BOM |
| OS / stack | AUTOSAR AP R24-11 `ara::com` + StbM, `IEEE 802.1AS-2025` gPTP daemon (dual-domain, hot standby, Drift_Tracking TLV), CP `StbM` peer for CAN time reference; `Dem`/`Dcm`/IdsM | IEEE 802.1AS-2025; AUTOSAR AP R24-11, accessed 2026-12-26 |
| Bus / PHY | 100/1000BASE-T1 PHC timestamped ports through `ECU-NW-SW`; CAN FD time-sync reference to rim buses; GNSS 1PPS | IEEE 802.3bw/bp; IEEE 802.1AS-2025 |
| Electrical | Independent filtered supply for GNSS/OCXO; 9–16 V nominal, cold-crank from 6 V *(illustrative)*; <= 30 mA whole-vehicle parked target *(illustrative)* | `REQ-NW-ENV-002`; *(illustrative)* |
| Thermal / power | Time partition + GNSS/OCXO 2–5 W *(illustrative)*; junction <= 125 °C *(silicon class limit)*; shared `HPC-CENTRAL` cold plate | `REQ-NW-ENV-001`; *(illustrative)* |
| Holdover / memory | OCXO/TCXO holdover <= 30 s *(illustrative; field report shows 180 ms gPTP recovery vs 50 ms budget assumption)*; dual-inverted time-quality state | *(illustrative / assumption)* |

### 1.4 Variant applicability

| Variant | Applicability of `ECU-NW-TSYNC` |
|---|---|
| `VAR-CEV-001` (battery electric) | Primary GNSS-disciplined GM + secondary domain at `HPC-ADAS`, IWF, Drift_Tracking TLV, skew rejection, `StbM` + CAN reference. |
| `VAR-PSUV-001` (premium ICE / PHEV) | Same dual-domain ADS-grade timebase *(assumption)*; extended GNSS spoof plausibility for V2X-assisted positioning. |
| `VAR-CVAN-001` (commercial van) | Single primary gPTP domain with BMCA/BTCA peer fallback and OCXO holdover; dual-domain hot standby disabled *(assumption)*. |

All variants share one `syncStatus` contract (`SYNCED`, `HOLDOVER`, `FREE_RUNNING`, `TIME_INVALID`) and one signed time-calibration parameter set; variants select configuration at boot from the active A/B slot with last-known-good fallback (`REQ-TSYNC-CFG-001`).

---

## 2. Use Cases and Mandatory Requirement Catalogue

### 2.1 Use cases (`UC-TSYNC-*`)

| UC ID | Use case | Actors | Trigger | Main flow | Postcondition | Trace |
|---|---|---|---|---|---|---|
| `UC-TSYNC-001` | GNSS qualification and grandmaster startup | GNSS receiver, `SWC-NW-TSYNC-GNSS`, `SWC-NW-GPTP-GM` | Authenticated wake and 1PPS acquisition | 1PPS plausibility → oscillator steering → PHC lock → primary domain enable → `StbM` valid | Qualified primary timebase active | `UC-NW-001`, `REQ-NW-PERF-001` |
| `UC-TSYNC-002` | Primary gPTP domain distribution | `SWC-NW-GPTP-GM`, `ECU-NW-SW`, end stations | Periodic `Sync`/`Follow_Up`/`Announce` | Static port config or BTCA → PHC timestamp → residence correction at bridges → `StbM` and DDS timestamp coherence | <= 1 us target over <= 7 hops *(illustrative)* | `UC-NW-005`, `REQ-NW-IF-004` |
| `UC-TSYNC-003` | Dual-domain hot standby and IWF selection | `SWC-NW-GPTP-HSBY`, `HPC-ADAS` secondary GM | Primary GM or path loss | Domain quality check → Drift_Tracking TLV → IWF time transform → hot-standby selection without BMCA → `syncStatus` update | Fusion keeps valid time or rejects frames | `UC-NW-005`, `REQ-NW-PERF-001` |
| `UC-TSYNC-004` | GNSS spoof / 1PPS loss and holdover | `SWC-NW-TSYNC-GNSS`, OCXO/TCXO | 1PPS jump, spoof suspicion or antenna loss | Plausibility rejection → freeze steering → OCXO/TCXO holdover → report `HOLDOVER` and oscillator drift bounds | Bounded drift inside calibration budget | `REQ-NW-SF-003`, `REQ-NW-IF-004` |
| `UC-TSYNC-005` | Time-integrity skew rejection and ADS safe reaction | `SWC-NW-GPTP-HSBY`, `HPC-ADAS`, safety island | Phase/frequency discontinuity or dual-domain skew | Reject high-skew update → publish `TIME_INVALID` → fusion discards stamped frames → MRM request over independent channel | No ADS action on invalid time | `UC-NW-007`, `REQ-NW-SF-003` |
| `UC-TSYNC-006` | CAN time reference and authenticated calibration | `SWC-NW-TSYNC-STBM`, `ZCU-*`, `ECU-NW-DIAG` | Periodic CAN sync or `0x29`-authenticated calibration write | `StbM` → CAN time reference / E2E supervision → DID/RID readout → signed calibration activation or rollback | Rim nodes aligned or explicitly unsynchronised | `REQ-NW-IF-004`, `REQ-NW-CFG-001` |

### 2.2 Mandatory requirement types (30 rows)

All eight mandatory types from [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) §3 are covered. Every unsourced numeric value is marked *(illustrative)* or *(assumption)*.

#### 2.2.1 Functional requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-TSYNC-FR-001` | `ECU-NW-TSYNC` shall act as gPTP time transmitter for the primary domain, transmitting IEEE 802.1AS-2025 `Sync`, `Follow_Up`, `Announce` and responding to pDelay using a PHC disciplined by qualified GNSS 1PPS. | Normative gPTP grandmaster baseline | ASIL-D *(illustrative)* / P1 | `REQ-NW-PERF-001`, `REQ-NW-IF-004`, IEEE 802.1AS-2025 | `STP-TSYNC-001` gPTP conformance |
| `REQ-TSYNC-FR-002` | On ADS variants, the time authority shall support two gPTP domains with hot standby without BMCA dependency, domain quality determination, an interworking function transforming two domain times to one application time, and the `Drift_Tracking` TLV. | IEEE 802.1ASdm-2024 consolidated into 802.1AS-2025 Clause 18 | ASIL-D *(ADS variant, assumption)* / P1 | `REQ-NW-PERF-001`, `UC-NW-005` | `STP-TSYNC-002` dual-domain failover |
| `REQ-TSYNC-FR-003` | The time authority shall publish AUTOSAR `StbM` time with an explicit `syncStatus` (synced / holdover / free-running / invalid) and provide a CAN time-sync reference to zone/rim consumers. | `REQ-NW-IF-004`; AP/CP time distribution | ASIL-D *(assumption)* / P1 | `REQ-NW-IF-004`, `IF-SDV-004` | `ITP-TSYNC-001` StbM/CAN reference |
| `REQ-TSYNC-FR-004` | The time authority shall reject gPTP updates with phase/frequency discontinuity or dual-domain skew above the calibrated threshold and publish `TIME_INVALID` instead of a silently corrected time. | Time integrity per IEEE 802.1AS-2025 | ASIL-D *(illustrative)* / P1 | `REQ-NW-SF-003`, `UC-NW-007` | `STP-TSYNC-002` skew-injection test |

#### 2.2.2 Performance and timing requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-TSYNC-PERF-001` | Primary gPTP shall maintain <= 1 us accuracy over <= 7 hops *(illustrative target; IEEE 802.1AS / 802.1ASdm drift TLV cites 1 us over 100 hops)* with an automotive fusion budget of +/- 500 ns *(assumption; TU/e measures < +/- 100 ns at 3 hops on NXP switch hardware)*. | Sourced accuracy envelope; vehicle budget pending calibration | ASIL-D *(assumption)* / P1 | `REQ-NW-PERF-001`, [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.5, §4 | `STP-TSYNC-001` offset measurement |
| `REQ-TSYNC-PERF-002` | Dual-domain hot-standby failover shall complete within a measured end-station recovery budget *(secondary field report measured 180 ms vs 50 ms assumed budget; measured value is a calibration gate, not an assumed pass)* without discontinuity in application time. | Field lesson: recovery can exceed budget | ASIL-D *(assumption)* / P1 | `REQ-NW-PERF-001`, [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.3, §2.5 | `STP-TSYNC-002` GM-cut recovery bench |
| `REQ-TSYNC-PERF-003` | GNSS 1PPS loss shall transition to OCXO/TCXO holdover with drift <= 1 us over <= 30 s *(illustrative)*, and `syncStatus` shall indicate `HOLDOVER` within <= 20 ms *(illustrative)*. | Bounded holdover and immediate status propagation | ASIL-D *(illustrative)* / P1 | `REQ-NW-IF-004`, `REQ-NW-SF-003` | `STP-TSYNC-001` GNSS cut HIL |
| `REQ-TSYNC-PERF-004` | `StbM` time distribution and `syncStatus` propagation to `HPC-ADAS` and `ECU-NW-SW` shall add <= 1 ms *(illustrative)* so fusion validity flags stay within the <= 20 ms supervision FTTI. | Fusion deadline alignment | ASIL-D *(illustrative)* / P1 | `REQ-NW-PERF-003`, `REQ-NW-IF-004` | `ITP-TSYNC-001` timestamped HIL |

#### 2.2.3 Safety requirements (ISO 26262:2018)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-TSYNC-SF-001` | No `ECU-NW-TSYNC` fault shall remove braking, steering, airbag, HV contactor or propulsion-inhibition paths; those remain on G1/G4 local islands with independent supply and clock. | Time is an enabling signal, not an actuator path | ASIL-D *(illustrative)* / P1 | `REQ-NW-SF-001`, `SF-SDV-001` | FMEA/FTA + `ATP-TSYNC-003` |
| `REQ-TSYNC-SF-002` | On GNSS spoof/plausibility fault, oscillator fault, Announce timeout or holdover expiry, the time authority shall invalidate `syncStatus` within FTTI <= 20 ms *(illustrative)* and `HPC-ADAS` shall reject unsynchronised sensor frames and request MRM over the independent safety channel. | Prevent unsafe use of invalid time | ASIL-D *(illustrative)* / P1 | `REQ-NW-SF-003`, `UC-NW-007` | `STP-TSYNC-002` fault injection + MRM |
| `REQ-TSYNC-SF-003` | Primary/secondary time selection, skew-validity bitmap and holdover timer shall be stored dual-inverted with independent CRC and monitored by the lockstep safety core, with freedom from interference against QM GNSS/V2X workloads. | ISO 26262-6 Annex D/E; FFI | ASIL-D *(illustrative)* / P1 | `REQ-NW-SF-004`, `HWE-SDV-003` | `UTP-TSYNC-003` MC/DC + FFI stress |

#### 2.2.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-TSYNC-SEC-001` | GNSS 1PPS and time-of-day shall be subject to plausibility checks (jump rate, satellite count, spoof/anomaly indicator *(assumption)*) before disciplining the PHC; unqualified sources shall not steer the vehicle timebase. | GNSS spoofing/jamming TARA | ASIL-D / SEC / P1 | `REQ-NW-SEC-002`, ISO/SAE 21434 TARA | `STP-TSYNC-002` spoof/jump injection |
| `REQ-TSYNC-SEC-002` | gPTP `Announce`/`Sync` on safety domains shall be statically configured or authenticated per CSMS; rogue timeTransmitter announcements shall be rejected and reported as SEv/QSEv to `ECU-NW-FW` IdsM. | Static external port configuration preferred for automotive hot standby | SEC / P1 | `REQ-NW-SEC-001`, IEEE 802.1AS-2025 hot standby | `ITP-TSYNC-002` rogue GM test |
| `REQ-TSYNC-SEC-003` | Time calibration, domain selection and holdover parameter writes shall require `0x29` Authentication (with `0x27` only for legacy workshop compatibility) and HSM-verified signed calibration; time-integrity failures shall produce StbM-timestamped QSEv. | ISO 14229-1:2026; UN R155/R156 | SEC / P1 | `REQ-NW-SEC-003`, `REQ-NW-SEC-004` | `STP-TSYNC-003` auth bypass test |

#### 2.2.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-TSYNC-DIAG-001` | `ECU-NW-TSYNC` shall report only its own Dem DFCs — `TSYNC_GNSS_PLAUSIBILITY`, `TSYNC_HOLDOVER_ACTIVE`, `TSYNC_HOLDOVER_EXPIRED`, `TSYNC_DUAL_DOMAIN_SKEW`, `TSYNC_DISCONTINUITY`, `TSYNC_PHC_FAULT`, `TSYNC_TIME_INVALID` — via `0x19` through the diagnostic gateway. | No proxy-path target-DTC fabrication | ASIL-D *(illustrative)* / P1 | `REQ-NW-DIAG-003`, `SF-SDV-003` | `STP-TSYNC-003` DFC sweep |
| `REQ-TSYNC-DIAG-002` | The time authority shall support `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E` and DID/RID readouts for `syncStatus`, domain numbers, PHC offset, GNSS quality, holdover drift and failover count *(numbers at variant freeze)*. | Field diagnosability of time integrity | ASIL-D *(illustrative)* / P2 | `REQ-NW-DIAG-002` | `STP-TSYNC-003` UDS sweep |
| `REQ-TSYNC-DIAG-003` | During OTA time-calibration campaigns the authority shall stage inactive calibration, verify CRC/signature, and activate at a domain epoch boundary with LKG rollback within <= 5 s *(illustrative)* on abort. | UN R156 safe update | ASIL-D *(illustrative)* / P1 | `REQ-NW-DIAG-004`, `NFR-SDV-004` | OTA abort/rollback test |
| `REQ-TSYNC-DIAG-004` | Time faults shall not fabricate consumer ECU DTCs; receiving nodes log their own sync-loss DFCs, while TSYNC reports only its own grandmaster/holdover DFCs and QSEv. | Fault attribution discipline | ASIL-D *(illustrative)* / P2 | `REQ-NW-DIAG-003` | `STP-TSYNC-003` disconnect test |

#### 2.2.6 Configuration and variant requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-TSYNC-CFG-001` | `ECU-NW-TSYNC` shall select one signed time configuration for `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` at boot from the active A/B slot with last-known-good fallback. | Variant portability | ASIL-D *(illustrative)* / P1 | `REQ-NW-CFG-001`, `DOM-SDV-003` | `ATP-TSYNC-001` variant matrix |
| `REQ-TSYNC-CFG-002` | Dual-domain hot standby, domain numbers, static external port-configuration map, IWF placement, `Drift_Tracking` TLV enablement, per-hop asymmetry compensation and skew threshold shall be signed calibration per IEEE 802.1AS-2025 / 802.1DG-2025. | Production dual-domain layout varies by OEM | ASIL-D *(assumption)* / P1 | `REQ-NW-CFG-002`, `REQ-NW-PERF-001` | Config audit + `STP-TSYNC-002` |
| `REQ-TSYNC-CFG-003` | Holdover duration, GNSS plausibility thresholds and recovery-budget targets shall be measured on target hardware and frozen per variant; dual-domain hot standby is ADS-grade, not a universal volume default. | Field lesson: assumed recovery budgets can fail | ASIL-D *(assumption)* / P1 | [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.3, §6 G3 | `STP-TSYNC-002` measurement sign-off |

#### 2.2.7 Interface requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-TSYNC-IF-001` | gPTP interface shall conform to IEEE 802.1AS-2025 `Sync`, `Follow_Up`, `Announce`, pDelay and, where dual-domain is enabled, `Drift_Tracking` TLV and phase/frequency discontinuity indication; 802.1ASdm-2024 hot standby is consolidated in AS-2025. | Primary standard baseline | ASIL-D *(assumption)* / P1 | `REQ-NW-IF-004`, IEEE 802.1AS-2025 | `STP-TSYNC-001` protocol conformance |
| `REQ-TSYNC-IF-002` | AUTOSAR `StbM` shall expose `TimeBaseIndication`, `syncStatus` and qualified time to AP `ara::com`, DDS participants and CP COM consumers, with E2E/CRC protection of status where safety-relevant. | Cross-platform time distribution | ASIL-D *(assumption)* / P1 | `REQ-NW-IF-004`, `IF-SDV-004` | `ITP-TSYNC-001` StbM conformance |
| `REQ-TSYNC-IF-003` | A CAN time-sync reference shall be emitted on configured rim buses at a variant-calibrated period *(illustrative: 100 ms)* for legacy consumers, with explicit unsynchronised indication when `syncStatus` is invalid. | Legacy CAN consumer alignment | QM / ASIL-B *(illustrative)* / P2 | `REQ-NW-IF-004` | `ITP-TSYNC-001` CAN capture |
| `REQ-TSYNC-IF-004` | GNSS 1PPS and time-of-day interface shall provide validity/spoof indicators *(assumption)*; 100/1000BASE-T1 PHC timestamped ports shall connect through `ECU-NW-SW` for both primary and secondary domains. | Sensor and transport boundary | ASIL-D *(assumption)* / P1 | `REQ-NW-PERF-001`, `REQ-NW-IF-004` | `STP-TSYNC-001` GNSS + PHC bench |

#### 2.2.8 Environmental, EMC, thermal and power requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-TSYNC-ENV-001` | Time/GNSS hardware shall meet UN R10 EMC, ISO 16750 electrical/environmental loads and LV 124 qualification *(variant-specific test plan pending)*; GNSS antenna path shall tolerate conducted/radiated interference without corrupting PHC discipline. | Regulatory and timing integrity under EMC | ASIL-D *(supporting, illustrative)* / P1 | `REQ-NW-ENV-003` | `STP-TSYNC-003` EMC/LV 124 |
| `REQ-TSYNC-ENV-002` | OCXO/TCXO holdover accuracy shall be verified over -40 to 105 °C ambient *(illustrative envelope; silicon/oscillator limit sourced at variant freeze)*; thermal derate shall prioritise time integrity over non-safety workloads. | Oscillator drift is temperature-dependent | ASIL-D *(illustrative)* / P1 | `REQ-NW-ENV-004` | `STP-TSYNC-003` thermal chamber |
| `REQ-TSYNC-ENV-003` | Independent filtered supply shall survive cold-crank from 6 V *(illustrative)*; whole-vehicle parked quiescent <= 30 mA *(illustrative)* with GNSS/OCXO sleep scheduling; supply transients shall not create a phase discontinuity. | Power-transient time integrity | ASIL-D *(illustrative)* / P2 | `REQ-NW-ENV-002`, `REQ-NW-ENV-004` | `STP-TSYNC-003` power cycling |

### 2.3 Hardware / Partition Architecture (HWE)

```mermaid
flowchart LR
  subgraph TIME["Time sources and oscillator"]
    GNSS["GNSS antenna receiver 1PPS ToD validity"]
    OCXO["OCXO TCXO holdover oscillator"]
    PPS["1PPS plausibility comparator"]
  end
  subgraph HOST["HPC-CENTRAL time partition"]
    PHC["Dual-domain PHC and timestamp unit"]
    M7["Lockstep safety monitor dual-inverted state"]
    A53["AP gPTP daemon IWF StbM"]
    HSM["HSM signed calibration and crypto"]
    XRDC["Hypervisor and XRDC isolation"]
  end
  subgraph NET["External time consumers"]
    SW["ECU-NW-SW dual-domain gPTP transit"]
    GM2["HPC-ADAS secondary GM domain"]
    STB["StbM and CAN time-sync reference"]
    SAFE["ECU-SY-SAFE independent safety gate"]
  end
  GNSS --> PPS
  OCXO --> PPS
  PPS --> PHC
  PHC --> A53
  PHC --> M7
  HSM --> A53
  HSM --> M7
  XRDC --> A53
  XRDC --> M7
  A53 --> SW
  GM2 --> SW
  A53 --> STB
  M7 -->|"syncStatus invalidation"| SAFE
```

Traces `HWE-NW-001`, `REQ-TSYNC-SF-003`, `REQ-TSYNC-ENV-002`.

---

## 3. V-Model Chain with Paired ATP / STP / ITP / UTP

`**Status**: Approved`. Level labels follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1; IDs follow the `spec-kit-v-model` v0.7.2 schema (`REQ`, `ATP`, `SYS`, `STP`, `HAZ`, `ARCH`, `ITP`, `MOD`, `UTP`). No `Implements`-directive guard bypass is used.

| Level | Development ID | Artefact / design statement | Paired test ID | Test level and verification focus | Trace to requirements / canonical IDs | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-TSYNC-001` | G1–G5 placement, `HPC-CENTRAL` + GNSS/OCXO board, dual-domain ADS option, variants `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` | `ATP-TSYNC-001` | Acceptance: time-architecture and variant calibration review | `REQ-TSYNC-CFG-001`, `REQ-TSYNC-CFG-003`, `DOM-NW-001`, `ECU-NW-TSYNC` | **Approved** |
| `SYS.1` | `SYS1-TSYNC-001` | Use cases `UC-TSYNC-001`..`006`, vehicle time-accuracy and integrity goals | `ATP-TSYNC-002` | Acceptance: vehicle HIL time-sync and MRM scenarios | `REQ-TSYNC-FR-001`..`004`, `REQ-TSYNC-PERF-001`..`004`, `UC-NW-005` | **Approved** |
| `SYS.1` / HARA | `HAZ-TSYNC-001` | HARA for timebase loss, spoofed 1PPS, skew/discontinuity, holdover expiry; ASIL targets *(illustrative)* | `ATP-TSYNC-003` | Acceptance: HARA/FTA/FMEA + TARA sign-off and safety-goal coverage | `REQ-TSYNC-SF-001`..`003`, `REQ-TSYNC-SEC-001`..`003`, `SF-SDV-002` | **Approved** |
| `SYS.2` | `SYS2-TSYNC-001` | Allocation to `ECU-NW-TSYNC` SWCs, primary/secondary domain layout, IWF placement, `syncStatus` contract, FTTI | `STP-TSYNC-001` | System test: gPTP accuracy, GNSS cut, holdover, StbM/CAN reference | `REQ-TSYNC-FR-001`, `REQ-TSYNC-FR-003`, `REQ-TSYNC-PERF-001`..`003`, `SYS2-NW-001` | **Approved** |
| `SYS.2` | `SYS2-TSYNC-002` | Dual-domain hot standby without BMCA, Drift_Tracking TLV, skew rejection, spoof quarantine, MRM interface | `STP-TSYNC-002` | System test: dual-domain failover, recovery measurement, skew/spoof injection | `REQ-TSYNC-FR-002`, `REQ-TSYNC-FR-004`, `REQ-TSYNC-PERF-002`, `REQ-TSYNC-SF-002` | **Approved** |
| `HWE` | `HWE-TSYNC-001` | PHC timestamp unit, GNSS/OCXO board, lockstep monitor, HSM, thermal/power envelope | `STP-TSYNC-003` | Hardware/system test: EMC/ISO 16750/LV 124, thermal holdover, power cycle, UDS sweep | `REQ-TSYNC-ENV-001`..`003`, `REQ-TSYNC-DIAG-001`..`004`, `HWE-NW-001` | **Approved** |
| `SWE.1` | `SWE1-TSYNC-001` | Software requirements and SSR: qualified time, dual-domain IWF, `syncStatus` invalidation, `0x29` calibration gate | `STP-TSYNC-004` | System test of SSR, DFC/DID and QSEv behaviour with fault injection | `REQ-TSYNC-IF-001`..`004`, `REQ-TSYNC-SEC-001`..`003`, `SWE1-NW-001` | **Approved** |
| `SWE.2` | `ARCH-TSYNC-001` (`SWE2-TSYNC-001`) | AUTOSAR AP architecture: four SWCs, gPTP daemon (802.1AS-2025), StbM, `ara::crypto`, IdsM, UCM/Dcm/Dem | `ITP-TSYNC-001` | Integration test: StbM distribution, CAN reference, gPTP/PHC alignment | `REQ-TSYNC-FR-001`, `REQ-TSYNC-FR-003`, `REQ-TSYNC-IF-002`..`003`, `ARCH-NW-001` | **Approved** |
| `SWE.2` | `SWE2-TSYNC-002` | Hot-standby state machine, IWF/domain-quality pipeline, GNSS plausibility and SEv reporting partitioning | `ITP-TSYNC-002` | Integration test: IWF failover, Drift_Tracking TLV, rogue GM, spoof QSEv | `REQ-TSYNC-FR-002`, `REQ-TSYNC-FR-004`, `REQ-TSYNC-SEC-001`..`002` | **Approved** |
| `SWE.3` | `MOD-TSYNC-001` (`SWE3-TSYNC-001`) | Module design: dual-inverted time-quality state, oscillator steering bounds, bounded drift computation | `UTP-TSYNC-001` | Unit test: GNSS jump reject, holdover drift bound, dual CRC, status invalidation | `REQ-TSYNC-SF-003`, `REQ-TSYNC-PERF-003`, `MOD-NW-001` | **Approved** |
| `SWE.3` | `MOD-TSYNC-002` (`SWE3-TSYNC-002`) | Module design: IWF time transform, skew comparator, discontinuity flag, BMCA/external-port state table | `UTP-TSYNC-002` | Unit test: skew threshold, discontinuity handling, external port config, IWF transform | `REQ-TSYNC-FR-002`, `REQ-TSYNC-FR-004`, `REQ-TSYNC-SEC-002` | **Approved** |
| `SWE.4` | `SWE4-TSYNC-001` | Code-level design: fixed-point PHC arithmetic, static tables, MISRA C:2025 / CERT C guards, no dynamic memory in time path | `UTP-TSYNC-003` | Unit test + static analysis: MC/DC on safety guards, overflow/underflow, no UB | `REQ-TSYNC-SF-001`..`003`, SWE.4 rules of the standard | **Approved** |

Paired chain summary: `DOM/SYS.1 -> ATP`, `SYS.2/HWE/SWE.1 -> STP`, `SWE.2 -> ITP`, `SWE.3/SWE.4 -> UTP`.

**Implements directives:** `SWE1-TSYNC-001` **Implements**: `SYS2-TSYNC-001`, `SYS2-TSYNC-002`; `ARCH-TSYNC-001` **Implements**: `SWE1-TSYNC-001`; `MOD-TSYNC-001` **Implements**: `ARCH-TSYNC-001`; `SWE4-TSYNC-001` **Implements**: `MOD-TSYNC-001`, `MOD-TSYNC-002`. **Status**: Approved *(pending OEM HARA/TARA, GNSS plausibility and measured recovery sign-off)*.

```mermaid
flowchart LR
  subgraph AP["AUTOSAR Adaptive Platform time cluster"]
    GM["SWC-NW-GPTP-GM primary GM"]
    HSBY["SWC-NW-GPTP-HSBY IWF and hot standby"]
    GNSS["SWC-NW-TSYNC-GNSS 1PPS plausibility"]
    STB["SWC-NW-TSYNC-STBM StbM and status"]
    GPTPD["IEEE 802.1AS-2025 gPTP daemon"]
    STBM["StbM functional cluster"]
    IDSM["IdsM QSEv reporter"]
    UCM["UCM signed calibration"]
  end
  subgraph CP["AUTOSAR Classic Platform peers"]
    CANREF["CAN time-sync reference"]
    DEM["Dem and Dcm"]
  end
  subgraph HW["Time hardware"]
    PHC["Dual-domain PHC"]
    OSC["OCXO TCXO holdover"]
    HSM["HSM signed calibration"]
  end
  GNSS --> PHC
  OSC --> PHC
  PHC --> GM
  PHC --> HSBY
  GM --> GPTPD
  HSBY --> GPTPD
  HSBY --> STB
  GM --> STB
  STB --> STBM
  STBM --> CANREF
  STBM --> DEM
  UCM --> HSM
  HSM --> GNSS
  HSM --> HSBY
  STB --> IDSM
```

Traces `ARCH-TSYNC-001`, `REQ-TSYNC-FR-001`..`004`.

---

## 4. Per-SWC Design

### 4.1 `SWC-NW-GPTP-GM` — gPTP Primary Grandmaster & Time Transmitter

**Role:** Implements the IEEE 802.1AS-2025 primary gPTP time transmitter with PHC-disciplined `Sync`, `Follow_Up` and `Announce` generation and pDelay responsiveness; supports BTCA / BMCA for volume variants and static external port configuration for ADS dual-domain hot standby. **Safety/security:** ASIL-D timebase *(illustrative)*. **Status**: Approved · `**Implements**: REQ-TSYNC-FR-001, REQ-TSYNC-PERF-001, REQ-TSYNC-IF-001, REQ-TSYNC-SEC-002`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Clock | Disciplined PHC from `SWC-NW-TSYNC-GNSS`, holdover drift bound | Qualified primary time scale | IEEE 802.1AS-2025 timeTransmitter |
| Protocol | `Announce`, pDelay requests from bridges/end stations | `Sync`, `Follow_Up`, `Announce`, pDelay responses | Static external port config (ADS) or BTCA (volume) |
| Config | Signed domain number, `syncInterval`/`announceInterval`, asymmetry compensation | Port state and domain activation | HSM CRC + signature; `0x29` gated update |

**Scheduling:** `Runnable_GPtpSyncTx` aligned to `syncInterval` *(illustrative: 125 ms; calibrated per 802.1DG-2025 profile)*; `Runnable_AnnounceTx` aligned to `announceInterval`; `Runnable_PhcSteer` 10 ms *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["Time and configuration"]
    PHC["Disciplined PHC and oscillator quality"]
    GNSSQ["1PPS qualification and holdover flag"]
    CFG["Signed domain and port config"]
    RX["gPTP Announce and pDelay requests"]
  end
  subgraph CORE["SWC-NW-GPTP-GM"]
    PORT["BTCA or static external port configuration"]
    STEER["Bounded PHC steering and drift guard"]
    TX["Sync Follow Up and Announce generator"]
    PDELAY["pDelay responder and asymmetry table"]
    FLAG["Time quality and syncStatus output"]
    SEV["SEv and Dem report"]
  end
  subgraph OUT["Outputs"]
    SW["ECU-NW-SW primary domain"]
    STB["SWC-NW-TSYNC-STBM"]
  end
  PHC --> STEER
  GNSSQ --> STEER
  CFG --> PORT
  RX --> PORT
  PORT --> TX
  PORT --> PDELAY
  STEER --> TX
  STEER --> FLAG
  TX --> SW
  PDELAY --> SW
  FLAG --> STB
  STEER -->|"Drift or phase jump exceeds bound"| SEV
```

```mermaid
flowchart TD
  START["PHC discipline or gPTP port event"]
  QUAL{"1PPS or holdover quality accepted"}
  MODE{"ADS static port config or volume BTCA"}
  ROLE{"Selected as primary timeTransmitter"}
  DRIFT{"Steering delta within bounded rate"}
  TX["Transmit qualified Sync Follow Up Announce"]
  HOLD["Freeze steering and publish quality degradation"]
  PASSIVE["Remain passive timeReceiver or hot standby"]
  START --> QUAL
  QUAL -->|"No"| HOLD
  QUAL -->|"Yes"| MODE
  MODE --> ROLE
  ROLE -->|"No"| PASSIVE
  ROLE -->|"Yes"| DRIFT
  DRIFT -->|"Yes"| TX
  DRIFT -->|"No"| HOLD
```

```mermaid
sequenceDiagram
  participant GNSS as "SWC-NW-TSYNC-GNSS"
  participant GM as "SWC-NW-GPTP-GM"
  participant SW as "ECU-NW-SW time aware bridges"
  participant ES as "HPC-ADAS end station"
  participant DEM as "Dem and IdsM"
  GNSS->>GM: "Qualified 1PPS and oscillator holdover bound"
  GM->>GM: "Bounded PHC steering and port role selection"
  GM->>SW: "Sync Follow Up Announce primary domain"
  SW->>ES: "Forward with residence time correction"
  ES->>SW: "pDelay request"
  SW->>GM: "pDelay request and asymmetry metadata"
  GM->>ES: "pDelay response via bridge"
  Note over GNSS,DEM: "Fault injection: 1PPS phase jump beyond plausibility"
  GNSS->>GM: "1PPS invalid holdover active"
  GM->>DEM: "Report TSYNC_HOLDOVER_ACTIVE and degraded time quality"
  GM->>ES: "Announce quality degradation and discontinuity indication"
```

```mermaid
stateDiagram-v2
  [*] --> FREE_RUN
  FREE_RUN --> DISCIPLINING: "1PPS qualified and steering within bound"
  DISCIPLINING --> PRIMARY_ACTIVE: "TimeTransmitter port selected"
  PRIMARY_ACTIVE --> STATIC_CONFIG: "ADS external port configuration active"
  PRIMARY_ACTIVE --> BTCA_ACTIVE: "Volume BTCA domain active"
  STATIC_CONFIG --> HOLDOVER: "1PPS lost and oscillator qualified"
  BTCA_ACTIVE --> HOLDOVER: "1PPS lost and oscillator qualified"
  HOLDOVER --> PRIMARY_ACTIVE: "1PPS requalified without discontinuity"
  HOLDOVER --> TIME_INVALID: "Holdover expired or drift bound exceeded"
  PRIMARY_ACTIVE --> TIME_INVALID: "Rogue Announce or phase jump"
  TIME_INVALID --> FREE_RUN: "Recovery and reinit"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| PHC steering rate violation | Bounded-rate comparator | Freeze steering, publish holdover/degraded quality | `TSYNC_PHC_FAULT`, `TSYNC_DISCONTINUITY` |
| Rogue `Announce` on safety domain | Static port ACL + time-integrity check | Reject rogue timeTransmitter, emit SEv/QSEv | `TSYNC_ROGUE_GM` QSEv |
| pDelay asymmetry out of calibration | Measured offset drift | Flag uncertainty, schedule recalibration | `TSYNC_PDELAY_ASYM` |

---

### 4.2 `SWC-NW-GPTP-HSBY` — Dual-Domain Hot Standby, IWF & Skew Rejection

**Role:** Implements IEEE 802.1ASdm-2024 / IEEE 802.1AS-2025 Clause 18 hot standby **without BMCA**, two gPTP domains with primary GM and HPC-created secondary domain, interworking function (IWF), domain-quality determination, `Drift_Tracking` TLV handling and time-integrity skew rejection. **Safety/security:** ASIL-D *(ADS variant, assumption)*. **Status**: Approved · `**Implements**: REQ-TSYNC-FR-002, REQ-TSYNC-FR-004, REQ-TSYNC-PERF-002, REQ-TSYNC-SF-002`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Domains | Primary domain time, secondary domain time from `HPC-ADAS`, `Drift_Tracking` TLV, discontinuity flags | Single application time via IWF, selected domain indicator | IEEE 802.1AS-2025 Clause 18; no BMCA on hot-standby domains |
| Quality | Domain quality metrics, skew threshold *(illustrative: 500 ns)*, measured recovery budget | Skew reject / domain switch / `TIME_INVALID` | Dual-inverted quality bitmap |
| Reporting | Failover count, skew violations, phase/frequency discontinuities | StbM-timestamped SEv/QSEv, Dem DFC | IDS protocol + `0x19` |

**Scheduling:** `Runnable_HsbyQuality` 10 ms *(illustrative)*; `Runnable_IwfSelect` event-driven on domain-quality change; recovery measured on target hardware (secondary field report 180 ms vs 50 ms assumption).

```mermaid
flowchart LR
  subgraph DOM["Two gPTP domains"]
    D0["Primary domain ECU-NW-TSYNC GM"]
    D1["Secondary domain HPC-ADAS GM"]
    TLV["Drift Tracking TLV and discontinuity flags"]
  end
  subgraph CORE["SWC-NW-GPTP-HSBY"]
    Q0["Primary domain quality and drift"]
    Q1["Secondary domain quality and drift"]
    SKEW["Skew and time integrity comparator"]
    IWF["Interworking function time transform"]
    SEL["Domain selection without BMCA"]
    FLAG["Dual-inverted syncStatus"]
  end
  subgraph OUT["Outputs"]
    STB["SWC-NW-TSYNC-STBM application time"]
    SAFE["HPC-ADAS fusion validity and MRM"]
    IDS["IdsM QSEv and Dem"]
  end
  D0 --> Q0
  D1 --> Q1
  TLV --> Q0
  TLV --> Q1
  Q0 --> SKEW
  Q1 --> SKEW
  SKEW --> IWF
  IWF --> SEL
  SEL --> FLAG
  FLAG --> STB
  FLAG --> SAFE
  SKEW --> IDS
```

```mermaid
flowchart TD
  START["Domain quality or IWF event"]
  Q0{"Primary domain quality sufficient"}
  Q1{"Secondary domain quality sufficient"}
  SKEW{"Inter-domain skew within calibrated threshold"}
  DISC{"Phase or frequency discontinuity indicated"}
  USE0["Select primary domain via IWF"]
  USE1["Hot standby select secondary domain via IWF"]
  INVALID["Publish TIME_INVALID and reject unsynchronised fusion"]
  START --> Q0
  Q0 -->|"Yes"| SKEW
  Q0 -->|"No"| Q1
  Q1 -->|"No"| INVALID
  Q1 -->|"Yes"| SKEW
  SKEW -->|"No"| INVALID
  SKEW -->|"Yes"| DISC
  DISC -->|"Yes"| INVALID
  DISC -->|"No"| USE0
  USE0 -->|"Primary GM lost"| USE1
  USE1 -->|"Primary requalified"| USE0
```

```mermaid
sequenceDiagram
  participant GM1 as "Primary GM ECU-NW-TSYNC"
  participant GM2 as "Secondary GM domain at HPC-ADAS"
  participant HSBY as "SWC-NW-GPTP-HSBY IWF"
  participant FUS as "HPC-ADAS fusion and safety island"
  participant IDSM as "ECU-NW-FW IdsM"
  GM1->>HSBY: "Primary domain Sync Follow Up Drift Tracking TLV"
  GM2->>HSBY: "Secondary domain Sync Follow Up"
  HSBY->>HSBY: "Evaluate domain quality and inter-domain skew"
  HSBY->>FUS: "IWF transformed time and primary selection"
  GM1--xHSBY: "Primary GM 1PPS lost"
  HSBY->>HSBY: "Hot standby selection without BMCA"
  HSBY->>FUS: "Secondary domain time via IWF and quality indication"
  Note over HSBY,IDSM: "Fault injection: high skew primary update"
  GM1->>HSBY: "Primary Sync with phase discontinuity"
  HSBY--xFUS: "Reject high skew update publish TIME_INVALID"
  HSBY->>IDSM: "SEv TSYNC_DUAL_DOMAIN_SKEW"
  FUS->>FUS: "Reject sensor frames and request MRM"
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> DUAL_DOMAIN: "Both domain qualities accepted and skew within bound"
  INIT --> TIME_INVALID: "Both domains invalid"
  DUAL_DOMAIN --> HOT_STANDBY: "Primary domain lost"
  HOT_STANDBY --> DUAL_DOMAIN: "Primary domain requalified"
  HOT_STANDBY --> TIME_INVALID: "Secondary domain also invalid"
  DUAL_DOMAIN --> SKEW_REJECT: "Inter-domain skew or discontinuity violation"
  SKEW_REJECT --> DUAL_DOMAIN: "Valid domain restored and skew within bound"
  SKEW_REJECT --> TIME_INVALID: "No valid domain"
  TIME_INVALID --> INIT: "Recovery and reinit"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Primary GM loss | Domain quality / Announce timeout | IWF hot-standby selection of secondary domain without BMCA | `TSYNC_PRIMARY_DOMAIN_LOST` |
| Dual-domain skew or discontinuity | Skew comparator + `Drift_Tracking` TLV | Reject update, `TIME_INVALID`, ADS fusion rejects frames | `TSYNC_DUAL_DOMAIN_SKEW`, `TSYNC_DISCONTINUITY` |
| IWF transform overflow / invalid quality | Bounded arithmetic + quality bitmap | Invalidate application time, no silent fallback | `TSYNC_IWF_FAULT` |

---

### 4.3 `SWC-NW-TSYNC-GNSS` — GNSS 1PPS Plausibility & OCXO/TCXO Holdover

**Role:** Qualifies GNSS 1PPS and time-of-day against spoof/jump/plausibility rules, steers the OCXO/TCXO with bounded slew rate, and implements oscillator holdover with drift estimation and explicit quality status. **Safety/security:** ASIL-D / SEC. **Status**: Approved · `**Implements**: REQ-TSYNC-PERF-003, REQ-TSYNC-SEC-001, REQ-TSYNC-SF-002, REQ-TSYNC-ENV-002`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| GNSS | 1PPS pulse, time-of-day, satellite count, spoof/jam indicator *(assumption)* | Qualified 1PPS or rejection reason | HSM-signed calibration thresholds |
| Oscillator | OCXO/TCXO frequency/temperature telemetry | Disciplined frequency control, holdover drift bound | Temperature-compensated drift model *(illustrative)* |
| Status | 1PPS jump, spoof alert, holdover timer | `SYNCED` / `HOLDOVER` / `FREE_RUNNING` / `TIME_INVALID`, SEv/QSEv | Dual-inverted quality state |

**Scheduling:** `Runnable_GnssQualify` event-driven on 1PPS interrupt; `Runnable_OscSteer` 10 ms *(illustrative)*; `Runnable_HoldoverMonitor` 10 ms *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["GNSS and oscillator inputs"]
    PPS["GNSS 1PPS and time of day"]
    IND["Satellite count and spoof jam indicators"]
    OSC["OCXO TCXO frequency and temperature"]
    CAL["Signed plausibility and holdover calibration"]
  end
  subgraph CORE["SWC-NW-TSYNC-GNSS"]
    PL["Jump rate and spoof plausibility"]
    STEER["Bounded frequency steering"]
    HOLD["Holdover timer and drift estimator"]
    QUAL["Dual-inverted clock quality"]
    SEV["SEv and Dem report"]
  end
  subgraph OUT["Outputs"]
    PHC["Disciplined PHC"]
    GM["SWC-NW-GPTP-GM"]
    STB["SWC-NW-TSYNC-STBM"]
  end
  PPS --> PL
  IND --> PL
  CAL --> PL
  OSC --> STEER
  OSC --> HOLD
  PL -->|"Qualified"| STEER
  PL -->|"Rejected"| HOLD
  STEER --> PHC
  HOLD --> PHC
  STEER --> QUAL
  HOLD --> QUAL
  QUAL --> GM
  QUAL --> STB
  PL --> SEV
  HOLD --> SEV
```

```mermaid
flowchart TD
  START["1PPS pulse or 1PPS timeout"]
  VALID{"GNSS validity and jump rate within bound"}
  SPOOF{"Spoof jam and satellite indicators clean"}
  HOLD{"Holdover timer and drift within calibrated budget"}
  LOCK["Disciplined SYNCED quality"]
  HOLDOVER["HOLDOVER quality with drift bound published"]
  INVALID["TIME_INVALID quality and SEv"]
  START --> VALID
  VALID -->|"No"| HOLD
  VALID -->|"Yes"| SPOOF
  SPOOF -->|"No"| HOLD
  SPOOF -->|"Yes"| LOCK
  HOLD -->|"Yes"| HOLDOVER
  HOLD -->|"No"| INVALID
```

```mermaid
sequenceDiagram
  participant GNSS as "GNSS receiver"
  participant Q as "SWC-NW-TSYNC-GNSS"
  participant OSC as "OCXO TCXO"
  participant GM as "SWC-NW-GPTP-GM"
  participant IDSM as "ECU-NW-FW IdsM"
  GNSS->>Q: "1PPS pulse ToD satellite count and validity"
  Q->>Q: "Jump rate and spoof plausibility check"
  Q->>OSC: "Bounded frequency steering command"
  OSC-->>Q: "Frequency and temperature telemetry"
  Q->>GM: "SYNCED quality and disciplined PHC"
  Note over GNSS,IDSM: "Fault injection: GNSS 1PPS spoof jump"
  GNSS->>Q: "1PPS with phase step beyond plausibility bound"
  Q--xGM: "Freeze steering and reject GNSS"
  Q->>OSC: "Switch to holdover drift estimator"
  Q->>GM: "HOLDOVER quality and drift bound"
  Q->>IDSM: "SEv TSYNC_GNSS_PLAUSIBILITY"
```

```mermaid
stateDiagram-v2
  [*] --> ACQUIRING
  ACQUIRING --> SYNCED: "1PPS valid spoof clean steering bounded"
  ACQUIRING --> HOLDOVER: "1PPS absent oscillator qualified"
  SYNCED --> HOLDOVER: "1PPS lost or spoof suspected"
  HOLDOVER --> SYNCED: "1PPS requalified without discontinuity"
  HOLDOVER --> TIME_INVALID: "Holdover timer expired or drift bound exceeded"
  SYNCED --> TIME_INVALID: "Oscillator fault"
  TIME_INVALID --> ACQUIRING: "Recovery and reinit"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| GNSS 1PPS phase jump / spoof indicator | Jump-rate and plausibility check | Reject GNSS, enter holdover, QSEv | `TSYNC_GNSS_PLAUSIBILITY` |
| GNSS antenna loss | 1PPS timeout | OCXO/TCXO holdover with drift bound | `TSYNC_HOLDOVER_ACTIVE` |
| Holdover expiry / oscillator drift | Holdover timer + temperature model | `TIME_INVALID`, ADS rejects stamped frames | `TSYNC_HOLDOVER_EXPIRED` |

---

### 4.4 `SWC-NW-TSYNC-STBM` — StbM Time Base, CAN Reference & Sync Status

**Role:** Exports the qualified timebase via AUTOSAR `StbM` (`TimeBaseIndication`, `syncStatus`) to AP `ara::com`/DDS consumers and CP COM consumers, emits a CAN time-sync reference, and reports own Dem DFCs and StbM-timestamped QSEv. **Safety/security:** ASIL-D *(assumption)*. **Status**: Approved · `**Implements**: REQ-TSYNC-FR-003, REQ-TSYNC-IF-002, REQ-TSYNC-IF-003, REQ-TSYNC-DIAG-001`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Time | IWF application time, `syncStatus`, discontinuity indicator | `StbM` time base, `syncStatus` flags | Dual-inverted status CRC; E2E on safety status |
| CAN | Qualified time from `StbM` | CAN time-sync reference frame at calibrated period *(illustrative: 100 ms)* | Explicit unsynchronised flag when invalid |
| Diagnostics | Own DFCs and SEv | `0x19`/`0x22` DID readout, QSEv to IdsM | No fabricated target-ECU DTCs |

**Scheduling:** `Runnable_StbMPublish` aligned to AP/CP timebase period; `Runnable_CanTimeTx` 100 ms *(illustrative)*; `Runnable_StatusGuard` 10 ms *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["Qualified time inputs"]
    IWF["IWF application time"]
    HOLD["Holdover and GNSS quality"]
    SKEW["Dual-domain skew and discontinuity"]
  end
  subgraph CORE["SWC-NW-TSYNC-STBM"]
    VAL["Dual-inverted syncStatus guard"]
    STB["AUTOSAR StbM time base"]
    CAN["CAN time-sync reference generator"]
    DID["DID RID and Dem reporter"]
    SEV["StbM stamped QSEv"]
  end
  subgraph OUT["Outputs"]
    AP["HPC-CENTRAL HPC-ADAS HPC-COCKPIT"]
    CP["ZCU and rim CAN consumers"]
    DIAG["Diagnostic gateway and IdsM"]
  end
  IWF --> VAL
  HOLD --> VAL
  SKEW --> VAL
  VAL --> STB
  VAL --> CAN
  VAL --> DID
  VAL --> SEV
  STB --> AP
  CAN --> CP
  DID --> DIAG
  SEV --> DIAG
```

```mermaid
flowchart TD
  START["Time quality change or periodic publish"]
  Q{"Qualified time available"}
  S{"syncStatus dual CRC valid"}
  PUB["Publish StbM time and CAN reference with status"]
  UNSYNC["Publish TIME_INVALID and unsynchronised CAN flag"]
  REJECT["Inhibit time publish and report Dem TSYNC_PHC_FAULT"]
  START --> S
  S -->|"No"| REJECT
  S -->|"Yes"| Q
  Q -->|"Yes"| PUB
  Q -->|"No"| UNSYNC
```

```mermaid
sequenceDiagram
  participant HSBY as "SWC-NW-GPTP-HSBY"
  participant STB as "SWC-NW-TSYNC-STBM"
  participant FUS as "HPC-ADAS DDS and fusion"
  participant ZCU as "ZCU-FL CAN time consumer"
  participant DIAG as "ECU-NW-DIAG and IdsM"
  HSBY->>STB: "Application time and syncStatus SYNCED"
  STB->>FUS: "StbM TimeBaseIndication and syncStatus"
  STB->>ZCU: "CAN time-sync reference frame"
  Note over HSBY,ZCU: "Fault injection: dual-domain skew violation"
  HSBY->>STB: "TIME_INVALID and discontinuity"
  STB->>FUS: "syncStatus TIME_INVALID fusion rejects frames"
  STB->>ZCU: "CAN reference with unsynchronised flag"
  STB->>DIAG: "Dem TSYNC_DUAL_DOMAIN_SKEW and QSEv"
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> SYNCED: "Qualified time and valid status CRC"
  INIT --> STATUS_FAULT: "Dual status CRC mismatch"
  SYNCED --> HOLDOVER: "Holdover quality reported"
  SYNCED --> TIME_INVALID: "Skew or discontinuity"
  HOLDOVER --> SYNCED: "1PPS requalified"
  HOLDOVER --> TIME_INVALID: "Holdover expired"
  TIME_INVALID --> SYNCED: "Qualified time restored"
  STATUS_FAULT --> INIT: "Recovery and reinit"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| `syncStatus` dual CRC mismatch | 10 ms status guard | Inhibit time publish; report fault | `TSYNC_PHC_FAULT` |
| CAN time reference missing/flagged invalid | CAN Tx supervision | Consumer marks CAN time reference unsynchronised | `TSYNC_CAN_REF_INVALID` QSEv |
| Time invalid propagated to fusion | `TIME_INVALID` indicator | `HPC-ADAS` rejects time-stamped frames, requests MRM | `TSYNC_TIME_INVALID` |

---

## 5. Cross-Cutting Failure, DTC and Timing Summary

| Fault class | Detection mechanism | Safe state | DTC / UDS handling |
|---|---|---|---|
| GNSS spoof / 1PPS jump | Jump-rate and plausibility check | Freeze steering, OCXO/TCXO holdover, QSEv | `TSYNC_GNSS_PLAUSIBILITY` |
| Holdover expiry / oscillator drift | Holdover timer + drift model | `TIME_INVALID`; ADS fusion rejects frames and requests MRM | `TSYNC_HOLDOVER_EXPIRED`, `TSYNC_TIME_INVALID` |
| Primary GM loss | Domain quality / Announce timeout | IWF hot-standby selection of secondary domain without BMCA | `TSYNC_PRIMARY_DOMAIN_LOST` |
| Dual-domain skew / discontinuity | Skew comparator + `Drift_Tracking` TLV | Reject high-skew update, `TIME_INVALID` | `TSYNC_DUAL_DOMAIN_SKEW`, `TSYNC_DISCONTINUITY` |
| Rogue timeTransmitter | Static external port config + time-integrity check | Reject Announce, SEv/QSEv | `TSYNC_ROGUE_GM` |
| `StbM` status CRC fault | Dual-inverted status guard | Inhibit time publication | `TSYNC_PHC_FAULT` |

Engineering budget *(illustrative)*: GNSS qualification <= 1 ms + bounded PHC steering <= 1 ms + IWF/skew evaluation <= 2 ms + `StbM`/CAN status propagation <= 1 ms = **<= 5 ms**, inside the <= 20 ms supervision FTTI. Steady-state gPTP accuracy target <= 1 us over <= 7 hops and +/- 500 ns automotive fusion budget are *(assumption)*; **end-station recovery must be measured on target silicon** because a secondary field report recorded 180 ms against a 50 ms assumed budget.

---

## Reality Cross-Check

1. **Dual-domain hot standby is now a published primary standard, not a research concept.** IEEE 802.1ASdm-2024 ("Hot Standby and Clock Drift Error Reduction", published 2024-10-04) specifies hot standby **without BMCA**, a function transforming the synchronized times of two gPTP domains into one application time (IWF), a function directing one domain's time into another, and mechanisms determining whether a domain has sufficient quality for hot standby; it is superseded/consolidated into **IEEE 802.1AS-2025** (published 2025-12-17), which specifies Clause 18 hot standby, multiple gPTP domains, time integrity/fault-tolerant timing, BTCA and `Drift_Tracking` TLV. With hot standby enabled, BTCA is disabled for the hot-standby domains and the synchronization tree is statically configured by network management. Therefore `ECU-NW-TSYNC` replaces the 01c single-GM + BMCA-only failover model with dual-domain hot standby on ADS variants.
2. **Production automated-driving deployments already use two gPTP domains.** The 2026 IEEE Ethernet & IP Automotive Technology Day presentation describes two interfaces carrying two gPTP domains (primary GM clockwise, secondary domain created by the HPC counter-clockwise), bridges forwarding both domains to all devices, end-station selection between equally valid time sources, and time-integrity checks rejecting high-skew updates. TU/e measurements on NXP switch hardware reported offsets < +/- 100 ns in a 3-hop network against a +/- 500 ns automotive gPTP requirement; IEEE 802.1ASdm drift TLV cites 1 us over 100 hops.
3. **Recovery and holdover budgets are calibration gates, not proven compliance.** A secondary field engineering report measured gPTP recovery at **180 ms against a 50 ms assumed budget**, and `P802.1DGei` (automotive time-synchronisation amendment to 802.1DG-2025) remains in progress. `REQ-TSYNC-CFG-003` therefore requires measured end-station recovery and oscillator holdover on target silicon before series sign-off; the 30 s holdover and <= 20 ms status-propagation values are *(illustrative / assumption)*.
4. **Automotive TSN profile constrains feature selection.** IEEE 802.1DG-2025 (published 2025-06-06) defines bounded-latency profiles for in-vehicle bridged Ethernet; AUTOSAR R24-11 provides deterministic TSN and StbM support. Static external port configuration without BMCA is favored for ADS dual-domain hot standby, while volume variants may retain BTCA/BMCA fallback *(assumption)*.
5. **10GBASE-T1 and CAN XL caveats.** Multi-gig 802.3ch PHYs are available (including MACsec-integrated devices), but 10GBASE-T1 is ADS-premium *(assumption)* rather than a volume time-distribution requirement; CAN XL (ISO 11898-1:2024, 2048 byte) remains evaluation-stage, so the CAN time-sync reference targets CAN FD rim buses *(assumption)*.
6. **Open calibration gaps.** The 2–5 W power envelope, <= 1 us/<= 7 hops accuracy, +/- 500 ns fusion budget, 500 ns skew threshold, 30 s holdover, 100 ms CAN reference period, 1 ms/125 ms gPTP intervals, 5 ms path budget and GNSS spoof-plausibility thresholds are *(illustrative)* or *(assumption)* and require OEM HARA/TARA, measured hardware recovery, per-hop asymmetry calibration and vehicle HIL verification for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`.

---

- **Vehicle-level failure-point handoff (`VLP-009` (P0-2)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), dual-domain gPTP hot standby, GNSS 1PPS spoof rejection and holdover expiry must be proven not to violate fusion or safety FTTI on the volume variant as well as ADS-grade variants *(residual vehicle-level proof item)*.
## References

All sources accessed **2026-12-26**. Standards-body and public-documentation URLs only; local-only toolchain and internal playbooks are referenced in plain code, not linked.

1. IEEE SA — IEEE Std 802.1AS-2025, Timing and Synchronization for Time-Sensitive Applications (published 2025-12-17; hot standby Clause 18, multiple gPTP domains, time integrity, BTCA, Drift_Tracking TLV) — <https://ieeexplore.ieee.org/document/11302966> ; <https://standards.ieee.org/ieee/802.1AS/11968> — accessed 2026-12-26.
2. IEEE SA — IEEE Std 802.1ASdm-2024, Amendment 3: Hot Standby and Clock Drift Error Reduction (published 2024-10-04, superseded by 802.1AS-2025; IWF, domain quality, no BMCA, 1 us over 100 hops) — <https://standards.ieee.org/ieee/802.1ASdm/11254> ; <https://1.ieee802.org/tsn/802-1asdm> — accessed 2026-12-26.
3. IEEE 802.1 AS Task Group — Compatibility for Ethernet between versions of IEEE 802.1AS (AS-2025 / ASdm-2024 interoperability, external port configuration, Drift_Tracking TLV) — <https://www.ieee802.org/1/files/public/docs2026/as-ostertag-interopannex-0926-v00.pdf> — accessed 2026-12-26.
4. IEEE SA — IEEE Std 802.1DG-2025, TSN Profile for Automotive In-Vehicle Ethernet Communications (published 2025-06-06; `P802.1DGei` proposed) — <https://standards.ieee.org/ieee/802.1DG/7480> — accessed 2026-12-26.
5. IEEE SA — Deploying gPTP in Production Autonomous Vehicles (2026 presentation; two gPTP domains, primary and HPC secondary time sources, skew rejection) — <https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf> — accessed 2026-12-26.
6. TU/e — Automotive gPTP measurement on NXP switch hardware (< +/- 100 ns at 3 hops vs +/- 500 ns target) — <https://pure.tue.nl/ws/files/88856819/MSc_Thesis_Pablo_Martin_Guijo_public.pdf> — accessed 2026-12-26.
7. Promwad (secondary engineering report) — gPTP recovery measured at 180 ms against 50 ms assumed budget — <https://promwad.com/news/automotive-ethernet-backbones-what-changes-when-zonal-architectures-move-from-concept-to-production> — accessed 2026-12-26.
8. AUTOSAR R24-11 — AP Release Overview (Deterministic Communication with TSN) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf> — accessed 2026-12-26.
9. IEEE 802.1 TSN Task Group — base standards 802.1AS-2025, 802.1DG-2025, 802.1Qbv-2015, 802.1Qci-2017, 802.1CB-2017 — <https://1.ieee802.org/tsn> — accessed 2026-12-26.
10. IEEE SA — IEEE Std 802.3ch-2020 (2.5/5/10GBASE-T1) — <https://standards.ieee.org/beyond-standards/time-sensitive-networking-for-automotive-in-vehicle-communications> — accessed 2026-12-26; ISO — ISO 11898-1:2024 (CAN XL) — <https://www.iso.org/standard/86384.html> — accessed 2026-12-26.
11. ISO — ISO 26262:2018 (Parts 2–9) — <https://www.iso.org/standard/68383.html> — accessed 2026-12-26; ISO — ISO/SAE 21434:2021 — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
12. ISO — ISO 14229-1:2026 (`0x27` SecurityAccess distinct from `0x29` Authentication) — <https://www.iso.org/standard/87227.html> — accessed 2026-12-26; UNECE — UN Regulation No. 155 — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26.

---

*End of ECU-NW-TSYNC dossier. Governing local references (plain code, not linked): `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`, `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, `scripts/validate-mermaid.mjs`, `scripts/check_repo.mjs`.*

